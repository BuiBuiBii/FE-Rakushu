"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Scissors,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  BookOpen,
  Plus,
  Trash2,
  RotateCcw,
} from "lucide-react";
import {
  TranscriptItem,
  TranscriptBunsetsu,
  TranscriptLearningUnit,
  TranscriptSpeaker,
} from "@/types/curator-transcript";
import {
  tokenizeJapaneseSegment,
  formatDisplayTime,
  secondsToTimeSpan,
  timeSpanToSeconds,
  redistributeTimestampsEvenly,
} from "@/services/kuromoji-service";
import { SubtitleCue, CharacterSpeaker } from "@/components/curator/video/types";

export interface SplitSegmentPart {
  text: string;
  subtitleText: string;
  startTime: string;
  endTime: string;
  transcriptItems: TranscriptItem[];
  bunsetsus: TranscriptBunsetsu[];
  learningUnits: TranscriptLearningUnit[];
}

export interface SplitSegmentData {
  parts: SplitSegmentPart[];
  firstPart: SplitSegmentPart;
  secondPart: SplitSegmentPart;
  speaker: TranscriptSpeaker;
  originalCueId: string;
  originalSequence: number;
}

interface SplitSegmentModalProps {
  isOpen: boolean;
  cue: SubtitleCue;
  cueSequence: number;
  characters?: CharacterSpeaker[];
  onClose: () => void;
  onConfirmSplit: (splitData: SplitSegmentData) => Promise<void>;
  onOpenAssignSpeaker?: () => void;
  isProcessing?: boolean;
  videoStatus?: string;
}

// Bảng màu cho các phân đoạn
export const SEGMENT_COLOR_THEMES = [
  {
    name: "Emerald",
    badgeBg: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    badgeActive: "bg-emerald-600 text-white border-emerald-600 shadow-sm",
    activeCard: "ring-2 ring-emerald-500 border-emerald-500/60 bg-emerald-50/40 dark:bg-emerald-950/20",
    inactiveCard: "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#121922]",
    tokenAssigned:
      "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-700",
    tokenDragging:
      "bg-emerald-200/90 text-emerald-950 border-emerald-400 dark:bg-emerald-800/70 dark:text-emerald-100",
    pillTag: "bg-emerald-600 text-white",
    indicatorBg: "bg-emerald-500",
    borderFocus: "focus:border-emerald-500",
  },
  {
    name: "Blue",
    badgeBg: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
    badgeActive: "bg-blue-600 text-white border-blue-600 shadow-sm",
    activeCard: "ring-2 ring-blue-500 border-blue-500/60 bg-blue-50/40 dark:bg-blue-950/20",
    inactiveCard: "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#121922]",
    tokenAssigned:
      "bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-900/40 dark:text-blue-200 dark:border-blue-700",
    tokenDragging:
      "bg-blue-200/90 text-blue-950 border-blue-400 dark:bg-blue-800/70 dark:text-blue-100",
    pillTag: "bg-blue-600 text-white",
    indicatorBg: "bg-blue-500",
    borderFocus: "focus:border-blue-500",
  },
  {
    name: "Amber",
    badgeBg: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    badgeActive: "bg-amber-600 text-white border-amber-600 shadow-sm",
    activeCard: "ring-2 ring-amber-500 border-amber-500/60 bg-amber-50/40 dark:bg-amber-950/20",
    inactiveCard: "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#121922]",
    tokenAssigned:
      "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-700",
    tokenDragging:
      "bg-amber-200/90 text-amber-950 border-amber-400 dark:bg-amber-800/70 dark:text-amber-100",
    pillTag: "bg-amber-600 text-white",
    indicatorBg: "bg-amber-500",
    borderFocus: "focus:border-amber-500",
  },
  {
    name: "Purple",
    badgeBg: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
    badgeActive: "bg-purple-600 text-white border-purple-600 shadow-sm",
    activeCard: "ring-2 ring-purple-500 border-purple-500/60 bg-purple-50/40 dark:bg-purple-950/20",
    inactiveCard: "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#121922]",
    tokenAssigned:
      "bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-900/40 dark:text-purple-200 dark:border-purple-700",
    tokenDragging:
      "bg-purple-200/90 text-purple-950 border-purple-400 dark:bg-purple-800/70 dark:text-purple-100",
    pillTag: "bg-purple-600 text-white",
    indicatorBg: "bg-purple-500",
    borderFocus: "focus:border-purple-500",
  },
  {
    name: "Rose",
    badgeBg: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    badgeActive: "bg-rose-600 text-white border-rose-600 shadow-sm",
    activeCard: "ring-2 ring-rose-500 border-rose-500/60 bg-rose-50/40 dark:bg-rose-950/20",
    inactiveCard: "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#121922]",
    tokenAssigned:
      "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-900/40 dark:text-rose-200 dark:border-rose-700",
    tokenDragging:
      "bg-rose-200/90 text-rose-950 border-rose-400 dark:bg-rose-800/70 dark:text-rose-100",
    pillTag: "bg-rose-600 text-white",
    indicatorBg: "bg-rose-500",
    borderFocus: "focus:border-rose-500",
  },
  {
    name: "Teal",
    badgeBg: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
    badgeActive: "bg-teal-600 text-white border-teal-600 shadow-sm",
    activeCard: "ring-2 ring-teal-500 border-teal-500/60 bg-teal-50/40 dark:bg-teal-950/20",
    inactiveCard: "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#121922]",
    tokenAssigned:
      "bg-teal-100 text-teal-900 border-teal-300 dark:bg-teal-900/40 dark:text-teal-200 dark:border-teal-700",
    tokenDragging:
      "bg-teal-200/90 text-teal-950 border-teal-400 dark:bg-teal-800/70 dark:text-teal-100",
    pillTag: "bg-teal-600 text-white",
    indicatorBg: "bg-teal-500",
    borderFocus: "focus:border-teal-500",
  },
];

// Các mẫu đuôi câu chuẩn trong tiếng Nhật
const VALID_ENDING_PATTERNS = [
  "です",
  "でした",
  "でしょう",
  "ではありません",
  "じゃありません",
  "ではない",
  "じゃない",
  "ます",
  "ました",
  "ません",
  "ましょう",
  "ませ",
  "ませんでした",
  "から",
  "ので",
  "けど",
  "けれど",
  "けれども",
  "が",
  "。",
  "、",
  "？",
  "！",
  "?",
  "!",
];

function isValidSentenceEnding(subText: string): boolean {
  const trimmed = subText.trim();
  if (!trimmed) return false;
  return VALID_ENDING_PATTERNS.some((pat) => trimmed.endsWith(pat));
}

/**
 * Chuẩn hóa mốc thời gian cho các phân đoạn đã sắp xếp theo thứ tự câu:
 * đảm bảo startTime của phân đoạn sau luôn lớn hơn endTime của phân đoạn trước ít nhất 0.01s
 * (không bị trùng timestamp) và mỗi phân đoạn có thời lượng tối thiểu hợp lệ.
 */
function normalizeSplitTimeRanges(
  rawRanges: Array<{ start: number; end: number }>,
  cueStartSec: number
): Array<{ start: number; end: number }> {
  if (rawRanges.length === 0) return [];

  const minPartDurCs = 5; // 0.05s tối thiểu cho mỗi phân đoạn
  const minGapCs = 1; // +0.01s tách biệt để startTime không trùng endTime phân đoạn trước

  const csRanges = rawRanges.map((r) => {
    const startCs = Math.round(Math.max(cueStartSec, r.start) * 100);
    const endCs = Math.max(startCs + 1, Math.round(Math.max(cueStartSec, r.end) * 100));
    return { startCs, endCs };
  });

  for (let i = 0; i < csRanges.length; i++) {
    if (i > 0 && csRanges[i].startCs <= csRanges[i - 1].endCs) {
      const nextStartCs = csRanges[i - 1].endCs + minGapCs;
      if (csRanges[i].endCs - nextStartCs >= minPartDurCs) {
        csRanges[i].startCs = nextStartCs;
      } else {
        const maxPrevEndCs = csRanges[i].endCs - minPartDurCs - minGapCs;
        if (maxPrevEndCs - csRanges[i - 1].startCs >= minPartDurCs) {
          csRanges[i - 1].endCs = maxPrevEndCs;
          csRanges[i].startCs = maxPrevEndCs + minGapCs;
        } else {
          csRanges[i].startCs = nextStartCs;
        }
      }
    }

    if (csRanges[i].endCs < csRanges[i].startCs + minPartDurCs) {
      csRanges[i].endCs = csRanges[i].startCs + minPartDurCs;
    }
  }

  return csRanges.map((r) => ({
    start: Number((r.startCs / 100).toFixed(2)),
    end: Number((r.endCs / 100).toFixed(2)),
  }));
}

/**
 * Sinh danh sách các biến thể có thể xuất hiện trong câu của một Đơn vị học tập
 * (Hỗ trợ chia động từ, tính từ, thể liên từ te/masu/renyoukei, động từ đuôi suru...)
 */
function getStemCandidates(expression: string, tokenSurface?: string): string[] {
  const candidates = new Set<string>();
  if (tokenSurface && tokenSurface.trim()) {
    candidates.add(tokenSurface.trim());
  }
  if (expression && expression.trim()) {
    const expr = expression.trim();
    candidates.add(expr);

    // Động từ Suru (VD: 説明する -> 説明, 説明し, 説明して, 説明した)
    if (expr.endsWith("する")) {
      const base = expr.slice(0, -2);
      if (base) {
        candidates.add(base);
        candidates.add(base + "し");
        candidates.add(base + "して");
        candidates.add(base + "した");
      }
    }
    // Động từ đuôi く (VD: いただく -> いただき, いただい, いただ)
    if (expr.endsWith("く")) {
      const base = expr.slice(0, -1);
      candidates.add(base + "き");
      candidates.add(base + "い");
      candidates.add(base + "いて");
      candidates.add(base + "いた");
      candidates.add(base);
    }
    // Động từ đuôi ぐ
    if (expr.endsWith("ぐ")) {
      const base = expr.slice(0, -1);
      candidates.add(base + "ぎ");
      candidates.add(base + "い");
      candidates.add(base + "いで");
      candidates.add(base);
    }
    // Động từ đuôi す
    if (expr.endsWith("す")) {
      const base = expr.slice(0, -1);
      candidates.add(base + "し");
      candidates.add(base + "して");
      candidates.add(base + "した");
    }
    // Động từ đuôi つ
    if (expr.endsWith("つ")) {
      const base = expr.slice(0, -1);
      candidates.add(base + "ち");
      candidates.add(base + "っ");
      candidates.add(base + "って");
    }
    // Động từ đuôi ぬ
    if (expr.endsWith("ぬ")) {
      const base = expr.slice(0, -1);
      candidates.add(base + "に");
      candidates.add(base + "ん");
    }
    // Động từ đuôi ぶ
    if (expr.endsWith("ぶ")) {
      const base = expr.slice(0, -1);
      candidates.add(base + "び");
      candidates.add(base + "ん");
      candidates.add(base + "んで");
    }
    // Động từ đuôi む
    if (expr.endsWith("む")) {
      const base = expr.slice(0, -1);
      candidates.add(base + "み");
      candidates.add(base + "ん");
      candidates.add(base + "んで");
    }
    // Động từ đuôi る (godan / ichidan)
    if (expr.endsWith("る")) {
      const base = expr.slice(0, -1);
      candidates.add(base); // Ichidan stem (VD: 食べる -> 食べ)
      candidates.add(base + "り"); // Godan stem
      candidates.add(base + "っ");
      candidates.add(base + "って");
    }
    // Động từ đuôi う
    if (expr.endsWith("う")) {
      const base = expr.slice(0, -1);
      candidates.add(base + "い");
      candidates.add(base + "っ");
      candidates.add(base + "って");
    }
    // Tính từ đuôi い
    if (expr.endsWith("い") && expr.length > 1) {
      const base = expr.slice(0, -1);
      candidates.add(base + "く");
      candidates.add(base + "かっ");
    }
  }
  return Array.from(candidates).filter(Boolean);
}

function findTokenIndicesInItems(
  items: TranscriptItem[],
  startChar: number,
  endChar: number
): { startTokenIndex: number; endTokenIndex: number } {
  if (!items || items.length === 0) return { startTokenIndex: 0, endTokenIndex: 0 };
  let curChar = 0;
  let startIdx = 0;
  let endIdx = 0;
  let foundStart = false;

  for (let i = 0; i < items.length; i++) {
    const len = (items[i].surface || items[i].text || "").length;
    const tokStart = curChar;
    const tokEnd = curChar + len;
    curChar = tokEnd;

    if (!foundStart && tokEnd > startChar) {
      startIdx = i;
      foundStart = true;
    }
    if (tokStart < endChar) {
      endIdx = i;
    }
  }

  return {
    startTokenIndex: Math.min(startIdx, items.length - 1),
    endTokenIndex: Math.min(Math.max(startIdx, endIdx), items.length - 1),
  };
}

interface SegmentSlot {
  id: string;
  name: string;
  customMeaning: string;
}

export function SplitSegmentModal({
  isOpen,
  cue,
  cueSequence,
  characters = [],
  onClose,
  onConfirmSplit,
  onOpenAssignSpeaker,
  isProcessing = false,
  videoStatus,
}: SplitSegmentModalProps) {
  const canShowVietnameseSubtitle = videoStatus
    ? videoStatus === "reviewing" || videoStatus === "approved"
    : !isProcessing;

  const isMissingCharacterRole = useMemo(() => {
    const rawSpeakerLabel = cue.originalSegment?.transcriptSpeaker?.speakerLabel;
    const rawSpeakerId = cue.originalSegment?.transcriptSpeaker?.id;
    const rawSpeakerSpkId =
      (cue.originalSegment as any)?.speakerId ||
      (cue.originalSegment?.transcriptSpeaker as any)?.speakerId;

    const matchedChar =
      characters.find((ch) => ch.id === cue.speakerId) ||
      characters.find((ch) => (ch as any).label && (ch as any).label === cue.speakerId) ||
      characters.find((ch) => (ch as any).speakerId && (ch as any).speakerId === cue.speakerId) ||
      characters.find((ch) => rawSpeakerLabel && (ch.id === rawSpeakerLabel || (ch as any).label === rawSpeakerLabel)) ||
      characters.find((ch) => rawSpeakerId && (ch.id === rawSpeakerId || (ch as any).label === rawSpeakerId)) ||
      characters.find((ch) => rawSpeakerSpkId && ((ch as any).speakerId === rawSpeakerSpkId || ch.id === rawSpeakerSpkId));

    const effectiveName = (
      matchedChar?.name ||
      cue.speakerName ||
      cue.originalSegment?.transcriptSpeaker?.name ||
      ""
    )
      .trim()
      .toLowerCase();

    if (
      !effectiveName ||
      effectiveName === "chưa gán vai" ||
      effectiveName === "chưa gán" ||
      effectiveName === "unassigned" ||
      effectiveName.startsWith("spk_")
    ) {
      return true;
    }

    return false;
  }, [cue, characters]);
  const [hasMounted, setHasMounted] = useState<boolean>(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const rawText = cue.japaneseText || "";
  const rawMeaning = cue.vietnameseMeaning || "";
  const cueStartSec = Math.max(0, cue.startTime);
  const cueEndSec = Math.max(cueStartSec, cue.endTime);
  const totalDuration = Math.max(0, cueEndSec - cueStartSec);

  // Danh sách items hiện tại của cue
  const originalItems: TranscriptItem[] = useMemo(() => {
    return (
      cue.transcriptItems ||
      cue.originalSegment?.transcriptItems ||
      []
    );
  }, [cue]);

  // Phân rã token breakpoints (bảo đảm mốc thời gian đơn điệu trong [cueStartSec, cueEndSec])
  const tokenBreakpoints = useMemo(() => {
    if (originalItems.length > 0) {
      let cumulativeText = "";
      let cursorSec = cueStartSec;
      return originalItems.map((item, idx) => {
        const charStartIndex = cumulativeText.length;
        cumulativeText += item.surface || item.text || "";
        const charEndIndex = cumulativeText.length;
        const fallbackStart = cueStartSec + (idx / originalItems.length) * totalDuration;
        const fallbackEnd = cueStartSec + ((idx + 1) / originalItems.length) * totalDuration;
        const rawStart = item.startTime ? timeSpanToSeconds(item.startTime) : fallbackStart;
        const rawEnd = item.endTime ? timeSpanToSeconds(item.endTime) : fallbackEnd;
        const itemStartSec = Math.max(cueStartSec, Math.min(cueEndSec, Math.max(cursorSec, rawStart)));
        const itemEndSec = Math.max(itemStartSec, Math.min(cueEndSec, rawEnd));
        cursorSec = itemEndSec;

        return {
          index: idx,
          surface: item.surface || item.text || "",
          charStartIndex,
          charEndIndex,
          cumulativeText,
          itemStartSec,
          itemEndSec,
          isValidEnding: isValidSentenceEnding(cumulativeText),
        };
      });
    }

    return Array.from(rawText).map((char, idx) => {
      const charStartIndex = idx;
      const cumulativeText = rawText.slice(0, idx + 1);
      const charEndIndex = idx + 1;
      const frac = (idx + 1) / rawText.length;
      return {
        index: idx,
        surface: char,
        charStartIndex,
        charEndIndex,
        cumulativeText,
        itemStartSec: cueStartSec + (idx / rawText.length) * totalDuration,
        itemEndSec: cueStartSec + frac * totalDuration,
        isValidEnding: isValidSentenceEnding(cumulativeText),
      };
    });
  }, [originalItems, rawText, cueStartSec, totalDuration]);

  // Ánh xạ danh sách Đơn vị học tập (Bảo đảm không bao giờ lọc nhầm hoặc làm mất đơn vị học tập thực sự)
  interface MappedLearningUnit {
    lu: TranscriptLearningUnit;
    expression: string;
    reading: string;
    meaning: string;
    jlptLevel: string;
    startChar: number;
    endChar: number;
  }

  const mappedLearningUnits = useMemo<MappedLearningUnit[]>(() => {
    // Chỉ giữ lại các đơn vị học tập thực tế (loại bỏ triệt để fallback/mock data)
    const originalList: TranscriptLearningUnit[] = (
      cue.learningUnits || cue.originalSegment?.learningUnits || []
    ).filter(
      (lu) =>
        lu &&
        !lu.id?.startsWith("fallback-lu-") &&
        !lu.id?.startsWith("mock-lu-") &&
        !lu.meaningVi?.startsWith("(Nghĩa của từ")
    );

    if (!originalList || originalList.length === 0 || !rawText) return [];

    let searchCursor = 0;

    return originalList.map((lu) => {
      const tokenSurface = (lu.tokenSurface || "").trim();
      const kuExpr = (lu.knowledgeUnit?.expression || lu.expression || "").trim();
      const displayExpr = tokenSurface || kuExpr || "Từ vựng";

      const reading =
        lu.reading || lu.knowledgeUnit?.reading || displayExpr;
      const meaning =
        lu.knowledgeMeaning?.meaning || lu.meaningVi || lu.meaning || "";
      const rawLevel =
        lu.knowledgeUnit?.proficiencyLevel || lu.jlptLevel || "N3";
      const jlptLevel =
        typeof rawLevel === "object" && rawLevel !== null
          ? (rawLevel as any).code || (rawLevel as any).name || "N3"
          : String(rawLevel || "N3");

      const candidates = getStemCandidates(kuExpr, tokenSurface);

      let startChar = -1;
      let endChar = -1;

      // 1. Kiểm tra Token Index (startTokenIndex / endTokenIndex hoặc startIndex / endIndex dạng token)
      let sTok = typeof lu.startTokenIndex === "number" ? lu.startTokenIndex : undefined;
      let eTok = typeof lu.endTokenIndex === "number" ? lu.endTokenIndex : undefined;
      if (sTok === undefined && typeof lu.startIndex === "number" && lu.startIndex >= 0 && lu.startIndex < tokenBreakpoints.length) {
        if (typeof lu.endIndex === "number" && lu.endIndex >= lu.startIndex && lu.endIndex < tokenBreakpoints.length) {
          sTok = lu.startIndex;
          eTok = lu.endIndex;
        }
      }

      if (sTok !== undefined && eTok !== undefined && sTok >= 0 && eTok < tokenBreakpoints.length && eTok >= sTok) {
        const bpS = tokenBreakpoints[sTok];
        const bpE = tokenBreakpoints[eTok];
        if (bpS && bpE) {
          const cS = bpS.charStartIndex;
          const cE = bpE.charEndIndex;
          const span = rawText.slice(cS, cE);
          if (candidates.some((c) => span === c || span.includes(c) || c.includes(span))) {
            startChar = cS;
            endChar = cE;
          }
        }
      }

      // 2. Kiểm tra nếu startIndex & endIndex là Character Index trong rawText
      if (
        startChar === -1 &&
        typeof lu.startIndex === "number" &&
        typeof lu.endIndex === "number" &&
        lu.startIndex >= 0 &&
        lu.endIndex <= rawText.length &&
        lu.endIndex > lu.startIndex
      ) {
        const sub = rawText.slice(lu.startIndex, lu.endIndex);
        if (candidates.some((c) => sub === c || sub.includes(c) || c.includes(sub))) {
          startChar = lu.startIndex;
          endChar = lu.endIndex;
        }
      }

      // 3. Tìm kiếm theo danh sách các dạng biến thể (candidates) trong rawText
      if (startChar === -1) {
        for (const cand of candidates) {
          const foundIdx = rawText.indexOf(cand, searchCursor);
          if (foundIdx !== -1) {
            startChar = foundIdx;
            endChar = foundIdx + cand.length;
            searchCursor = endChar;
            break;
          }
        }
      }

      // 4. Nếu chưa thấy ở sau searchCursor, tìm từ đầu câu rawText
      if (startChar === -1) {
        for (const cand of candidates) {
          const foundIdx = rawText.indexOf(cand, 0);
          if (foundIdx !== -1) {
            startChar = foundIdx;
            endChar = foundIdx + cand.length;
            break;
          }
        }
      }

      // 5. Khớp qua tokenBreakpoints (so khớp surface của token)
      if (startChar === -1) {
        for (const bp of tokenBreakpoints) {
          if (candidates.some((c) => bp.surface === c || bp.surface.includes(c) || c.includes(bp.surface))) {
            startChar = bp.charStartIndex;
            endChar = bp.charEndIndex;
            break;
          }
        }
      }

      // 6. Fallback an toàn: nếu vẫn không khớp vị trí ký tự, sử dụng vị trí token hoặc cursor để KHÔNG BAO GIỜ bị mất learning unit
      if (startChar === -1 || endChar === -1) {
        if (sTok !== undefined && tokenBreakpoints[sTok]) {
          startChar = tokenBreakpoints[sTok].charStartIndex;
          endChar = tokenBreakpoints[eTok ?? sTok]?.charEndIndex || tokenBreakpoints[sTok].charEndIndex;
        } else {
          startChar = searchCursor;
          endChar = Math.min(rawText.length, searchCursor + Math.max(1, displayExpr.length));
        }
      }

      return {
        lu,
        expression: displayExpr,
        reading,
        meaning,
        jlptLevel,
        startChar,
        endChar,
      };
    });
  }, [cue, rawText, tokenBreakpoints]);

  // Trạng thái các phân đoạn do curator tạo (không tạo sẵn phân đoạn cắt cứng)
  const [segments, setSegments] = useState<SegmentSlot[]>([
    { id: "seg-1", name: "Phân đoạn 1", customMeaning: rawMeaning },
    { id: "seg-2", name: "Phân đoạn 2", customMeaning: "" },
  ]);

  // Phân đoạn đang được chọn để nhận các ký tự được kéo/ấn
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number>(0);

  // Mảng lưu trữ phân đoạn được gán cho từng token (chỉ số segment hoặc null nếu chưa gán)
  const [assignedSegmentOfToken, setAssignedSegmentOfToken] = useState<(number | null)[]>([]);

  // Trạng thái kéo chuột
  const [isMouseDown, setIsMouseDown] = useState<boolean>(false);
  const [dragStartIdx, setDragStartIdx] = useState<number | null>(null);
  const [dragCurrentIdx, setDragCurrentIdx] = useState<number | null>(null);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Khởi tạo khi mở modal
  useEffect(() => {
    if (isOpen) {
      setSegments([
        { id: "seg-1", name: "Phân đoạn 1", customMeaning: rawMeaning },
        { id: "seg-2", name: "Phân đoạn 2", customMeaning: "" },
      ]);
      setActiveSegmentIndex(0);
      setAssignedSegmentOfToken(new Array(tokenBreakpoints.length).fill(null));
      setErrorMessage(null);
      setIsMouseDown(false);
      setDragStartIdx(null);
      setDragCurrentIdx(null);
    }
  }, [isOpen, tokenBreakpoints.length, rawMeaning]);

  // Lắng nghe sự kiện nhả chuột toàn màn hình để gán vùng token được chọn
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isMouseDown && dragStartIdx !== null && dragCurrentIdx !== null) {
        const start = Math.min(dragStartIdx, dragCurrentIdx);
        const end = Math.max(dragStartIdx, dragCurrentIdx);
        const isSingleClick = start === end;

        setAssignedSegmentOfToken((prev) => {
          const next = [...prev];
          if (isSingleClick && prev[start] === activeSegmentIndex) {
            // Nhấn lại vào từ đã gán phân đoạn này -> Hủy gán (trở về null)
            next[start] = null;
          } else {
            for (let i = start; i <= end; i++) {
              next[i] = activeSegmentIndex;
            }
          }
          return next;
        });
        setErrorMessage(null);
      }
      setIsMouseDown(false);
      setDragStartIdx(null);
      setDragCurrentIdx(null);
    };

    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, [isMouseDown, dragStartIdx, dragCurrentIdx, activeSegmentIndex]);

  // Thêm một phân đoạn mới
  const handleAddSegment = () => {
    const nextIdx = segments.length;
    const newSeg: SegmentSlot = {
      id: `seg-${Date.now()}-${nextIdx + 1}`,
      name: `Phân đoạn ${nextIdx + 1}`,
      customMeaning: "",
    };
    setSegments((prev) => [...prev, newSeg]);
    setActiveSegmentIndex(nextIdx);
    setErrorMessage(null);
  };

  // Xóa một phân đoạn (nếu có hơn 2 phân đoạn)
  const handleRemoveSegment = (segIdxToRemove: number) => {
    if (segments.length <= 2) {
      setErrorMessage("Cần duy trì tối thiểu 2 phân đoạn để thực hiện tách!");
      return;
    }

    setSegments((prev) => {
      const filtered = prev.filter((_, idx) => idx !== segIdxToRemove);
      return filtered.map((s, idx) => ({
        ...s,
        name: `Phân đoạn ${idx + 1}`,
      }));
    });

    // Cập nhật lại các token được gán
    setAssignedSegmentOfToken((prev) => {
      return prev.map((val) => {
        if (val === null) return null;
        if (val === segIdxToRemove) return null; // Trở về trạng thái chưa gán
        if (val > segIdxToRemove) return val - 1; // Giảm index
        return val;
      });
    });

    if (activeSegmentIndex >= segments.length - 1) {
      setActiveSegmentIndex(Math.max(0, segments.length - 2));
    }
    setErrorMessage(null);
  };

  // Đặt lại toàn bộ gán ký tự (bắt đầu lại từ đầu)
  const handleResetAssignments = () => {
    setAssignedSegmentOfToken(new Array(tokenBreakpoints.length).fill(null));
    setErrorMessage(null);
  };

  // Tự động phân bổ đều theo số phân đoạn hiện tại (Tiện ích cho curator)
  const handleAutoSuggest = () => {
    const totalTokens = tokenBreakpoints.length;
    const numSegs = segments.length;
    if (numSegs <= 0 || totalTokens <= 0) return;

    const tokensPerSeg = Math.ceil(totalTokens / numSegs);
    const newAssigned: number[] = [];

    for (let i = 0; i < totalTokens; i++) {
      const seg = Math.min(numSegs - 1, Math.floor(i / tokensPerSeg));
      newAssigned.push(seg);
    }

    setAssignedSegmentOfToken(newAssigned);
    setErrorMessage(null);
  };

  // Tính toán dữ liệu chi tiết cho từng phân đoạn
  const segmentDetails = useMemo(() => {
    const baseDetails = segments.map((seg, segIdx) => {
      const theme = SEGMENT_COLOR_THEMES[segIdx % SEGMENT_COLOR_THEMES.length];
      const assignedTokenIndices: number[] = [];

      assignedSegmentOfToken.forEach((val, tIdx) => {
        if (val === segIdx) assignedTokenIndices.push(tIdx);
      });

      // Sắp xếp token theo thứ tự xuất hiện trong câu
      assignedTokenIndices.sort((a, b) => a - b);

      if (assignedTokenIndices.length === 0) {
        return {
          ...seg,
          theme,
          assignedTokenIndices,
          text: "",
          startChar: 0,
          endChar: 0,
          startTimeSec: cueStartSec,
          endTimeSec: cueEndSec,
          learningUnits: [],
          isValidEnding: false,
          isContiguous: true,
        };
      }

      const firstToken = tokenBreakpoints[assignedTokenIndices[0]];
      const lastToken = tokenBreakpoints[assignedTokenIndices[assignedTokenIndices.length - 1]];

      const startChar = firstToken.charStartIndex;
      const endChar = lastToken.charEndIndex;

      // Kiểm tra tính liên tục của các token
      let isContiguous = true;
      for (let i = 0; i < assignedTokenIndices.length - 1; i++) {
        if (assignedTokenIndices[i + 1] !== assignedTokenIndices[i] + 1) {
          isContiguous = false;
          break;
        }
      }

      // Văn bản phân đoạn: nếu liền mạch thì cắt từ chuỗi gốc, nếu không thì ghép các token được gán
      const text = isContiguous
        ? rawText.slice(startChar, endChar).trim()
        : assignedTokenIndices.map((i) => tokenBreakpoints[i].surface).join("").trim();

      const startTimeSec = firstToken.itemStartSec;
      const endTimeSec = lastToken.itemEndSec;

      // Đơn vị học tập được bảo toàn trong phân đoạn này
      const preservedLus = mappedLearningUnits
        .filter((item) => {
          // Lấy tất cả token thuộc phạm vi của LU này
          const tokensInLu = tokenBreakpoints.filter(
            (bp) => !(bp.charEndIndex <= item.startChar || bp.charStartIndex >= item.endChar)
          );
          if (tokensInLu.length === 0) {
            return isContiguous && item.startChar >= startChar && item.endChar <= endChar;
          }
          // LU thuộc phân đoạn này nếu tất cả các token của nó đều được gán cho phân đoạn này
          return tokensInLu.every((t) => assignedSegmentOfToken[t.index] === segIdx);
        })
        .map((item) => {
          const relStart = Math.max(0, item.startChar - startChar);
          const relEnd = Math.max(relStart, item.endChar - startChar);
          return {
            ...item,
            relStart,
            relEnd,
            lu: {
              ...item.lu,
              tokenSurface: item.expression,
              expression: item.expression,
              startIndex: relStart,
              endIndex: relEnd,
            },
          };
        });

      return {
        ...seg,
        theme,
        assignedTokenIndices,
        text,
        startChar,
        endChar,
        startTimeSec,
        endTimeSec,
        learningUnits: preservedLus,
        isValidEnding: isValidSentenceEnding(text),
        isContiguous,
      };
    });

    // Chuẩn hóa mốc thời gian theo thứ tự xuất hiện để không trùng endTime trước với startTime sau
    const assignedChronological = baseDetails
      .map((item, idx) => ({ idx, item }))
      .filter(({ item }) => item.assignedTokenIndices.length > 0)
      .sort((a, b) => a.item.startChar - b.item.startChar);

    if (assignedChronological.length === 0) {
      return baseDetails;
    }

    const normalized = normalizeSplitTimeRanges(
      assignedChronological.map(({ item }) => ({
        start: item.startTimeSec,
        end: item.endTimeSec,
      })),
      cueStartSec
    );

    const adjustedByIdx = new Map<number, { start: number; end: number }>();
    assignedChronological.forEach(({ idx }, nIdx) => {
      adjustedByIdx.set(idx, normalized[nIdx]);
    });

    return baseDetails.map((item, idx) => {
      const adj = adjustedByIdx.get(idx);
      if (!adj) return item;
      return {
        ...item,
        startTimeSec: adj.start,
        endTimeSec: adj.end,
      };
    });
  }, [segments, assignedSegmentOfToken, tokenBreakpoints, rawText, cueStartSec, cueEndSec, mappedLearningUnits]);

  // Kiểm tra số lượng token chưa được gán
  const unassignedCount = useMemo(() => {
    return assignedSegmentOfToken.filter((val) => val === null).length;
  }, [assignedSegmentOfToken]);

  // Kiểm tra các Đơn vị học tập bị cắt ngang giữa 2 phân đoạn khác nhau
  const slicedLearningUnits = useMemo(() => {
    if (!mappedLearningUnits || mappedLearningUnits.length === 0) return [];
    return mappedLearningUnits.filter((item) => {
      const tokensInLu = tokenBreakpoints.filter(
        (bp) => !(bp.charEndIndex <= item.startChar || bp.charStartIndex >= item.endChar)
      );
      if (tokensInLu.length <= 1) return false;
      const assignedSegs = tokensInLu.map((t) => assignedSegmentOfToken[t.index]);
      const nonNullSegs = assignedSegs.filter((s) => s !== null);
      return new Set(nonNullSegs).size > 1;
    });
  }, [mappedLearningUnits, tokenBreakpoints, assignedSegmentOfToken]);

  // Kiểm tra tính hợp lệ tổng thể để xác nhận tách
  const validationError = useMemo<string | null>(() => {
    if (isMissingCharacterRole) {
      return "Hãy phân vai nhân vật trước khi tách phân đoạn.";
    }

    if (segments.length < 2) {
      return "Cần ít nhất 2 phân đoạn để thực hiện tách.";
    }

    // Kiểm tra xem có phân đoạn nào chưa có ký tự không
    for (let i = 0; i < segmentDetails.length; i++) {
      if (segmentDetails[i].assignedTokenIndices.length === 0) {
        return `${segments[i].name} chưa được gán từ nào. Vui lòng ấn vào phân đoạn này và kéo các từ tương ứng.`;
      }
      if (!segmentDetails[i].isContiguous) {
        return `Ký tự trong ${segments[i].name} đang bị ngắt quãng không liền mạch. Vui lòng kéo liên tục các từ theo thứ tự câu.`;
      }
    }

    if (unassignedCount > 0) {
      return `Còn ${unassignedCount} từ chưa được đưa vào phân đoạn nào. Vui lòng gán hết các từ trong câu.`;
    }

    if (canShowVietnameseSubtitle) {
      for (let i = 0; i < segmentDetails.length; i++) {
        if (!segmentDetails[i].customMeaning.trim()) {
          return `Bản dịch tiếng Việt cho ${segmentDetails[i].name} không được để trống.`;
        }
      }
    }

    return null;
  }, [isMissingCharacterRole, segments, segmentDetails, unassignedCount, canShowVietnameseSubtitle]);

  // Xác nhận tách phân đoạn
  const handleConfirm = async () => {
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      // Sắp xếp các phân đoạn theo thứ tự xuất hiện trong câu và đảm bảo không trùng mốc start/end
      const rawSorted = [...segmentDetails].sort((a, b) => a.startChar - b.startChar);
      const normalizedRanges = normalizeSplitTimeRanges(
        rawSorted.map((part) => ({
          start: part.startTimeSec,
          end: part.endTimeSec,
        })),
        cueStartSec
      );

      const sortedDetails = rawSorted.map((part, idx) => ({
        ...part,
        startTimeSec: normalizedRanges[idx].start,
        endTimeSec: normalizedRanges[idx].end,
      }));

      // Phân rã Kuromoji song song cho tất cả các phân đoạn
      const tokenizedParts = await Promise.all(
        sortedDetails.map(async (part) => {
          const partStartSpan = secondsToTimeSpan(part.startTimeSec);
          const partEndSpan = secondsToTimeSpan(part.endTimeSec);

          let tokenized = null;
          try {
            tokenized = await tokenizeJapaneseSegment(part.text, partStartSpan, partEndSpan);
          } catch (_) {}

          let finalItems: TranscriptItem[] = [];
          if (tokenized?.items && tokenized.items.length > 0) {
            finalItems = redistributeTimestampsEvenly(tokenized.items, partStartSpan, partEndSpan);
          } else {
            const sliced = part.assignedTokenIndices.map((i) => originalItems[i]).filter(Boolean);
            if (sliced.length > 0) {
              finalItems = redistributeTimestampsEvenly(sliced, partStartSpan, partEndSpan);
            }
          }

          // Bảo toàn các Learning Units với token index tương đối (chỉ giữ LU thực sự, tuyệt đối không tạo mock/fallback data)
          const finalLus: TranscriptLearningUnit[] =
            part.learningUnits.length > 0
              ? part.learningUnits.map((m) => {
                  const { startTokenIndex, endTokenIndex } = findTokenIndicesInItems(
                    finalItems,
                    m.relStart,
                    m.relEnd
                  );
                  return {
                    ...m.lu,
                    tokenSurface: m.expression,
                    expression: m.expression,
                    startIndex: m.relStart,
                    endIndex: m.relEnd,
                    startTokenIndex,
                    endTokenIndex,
                  };
                })
              : [];

          const partPayload: SplitSegmentPart = {
            text: part.text,
            subtitleText: part.customMeaning.trim(),
            startTime: partStartSpan,
            endTime: partEndSpan,
            transcriptItems: finalItems,
            bunsetsus: tokenized?.bunsetsus || [],
            learningUnits: finalLus,
          };

          return partPayload;
        })
      );

      const splitPayload: SplitSegmentData = {
        parts: tokenizedParts,
        firstPart: tokenizedParts[0],
        secondPart: tokenizedParts[1] || tokenizedParts[0],
        speaker: cue.originalSegment?.transcriptSpeaker || {
          speakerLabel: cue.speakerId || "spk_0",
          id: cue.speakerId || null,
          name: cue.speakerName || cue.originalSegment?.transcriptSpeaker?.name || null,
          japaneseName: null,
          themeColor: "#5B8267",
          avatarKey: null,
          description: null,
        },
        originalCueId: cue.id,
        originalSequence: cueSequence,
      };

      await onConfirmSplit(splitPayload);
      onClose();
    } catch (err: any) {
      console.error("[SplitSegmentModal] Lỗi thực hiện tách segment:", err);
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.title ||
        err?.message ||
        "Không thể hoàn tất thao tác tách phân đoạn. Vui lòng thử lại.";
      setErrorMessage(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !hasMounted) return null;

  const activeTheme = SEGMENT_COLOR_THEMES[activeSegmentIndex % SEGMENT_COLOR_THEMES.length];

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-3xl bg-white dark:bg-[#141d26] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal Header ── */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#16202a] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] font-bold flex items-center justify-center shrink-0 border border-[#5B8267]/25">
              <Scissors className="w-4 h-4" />
            </span>
            <div className="truncate">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white truncate flex items-center gap-2">
                <span>Tách phân đoạn phụ đề tùy chỉnh</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
                  #{cueSequence}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                {formatDisplayTime(secondsToTimeSpan(cueStartSec))} → {formatDisplayTime(secondsToTimeSpan(cueEndSec))} ({totalDuration.toFixed(2)}s)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Modal Body (Scrollable) ── */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          {/* Cảnh báo bắt buộc phân vai nhân vật trước khi tách */}
          {isMissingCharacterRole && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/70 dark:border-amber-700/60 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="font-semibold">
                  Hãy phân vai nhân vật trước khi tách phân đoạn.
                </span>
              </div>
              {onOpenAssignSpeaker && (
                <button
                  type="button"
                  onClick={onOpenAssignSpeaker}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors shrink-0 cursor-pointer"
                >
                  Phân vai ngay
                </button>
              )}
            </div>
          )}

          {/* ── Segment Selector Toolbar ── */}
          <div className="p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-[#121922] space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <span>Chọn phân đoạn đang làm việc:</span>
                <span className="text-[11px] font-normal text-slate-400">
                  (Ấn vào phân đoạn, sau đó bôi đen các từ ở dưới để gán vào phân đoạn đó)
                </span>
              </label>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleAutoSuggest}
                  title="Tự động phân bổ đều từ vào các phân đoạn hiện có"
                  className="px-2 py-1 rounded-lg text-[10.5px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3 text-[#5B8267]" />
                  <span>Tự động chia đều</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetAssignments}
                  title="Đặt lại toàn bộ từ về chưa gán"
                  className="px-2 py-1 rounded-lg text-[10.5px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3 text-slate-400" />
                  <span>Đặt lại</span>
                </button>
              </div>
            </div>

            {/* List of segment tabs */}
            <div className="flex items-center gap-2 flex-wrap">
              {segments.map((seg, idx) => {
                const theme = SEGMENT_COLOR_THEMES[idx % SEGMENT_COLOR_THEMES.length];
                const isActive = activeSegmentIndex === idx;
                const assignedCount = assignedSegmentOfToken.filter((v) => v === idx).length;

                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => {
                      setActiveSegmentIndex(idx);
                      setErrorMessage(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${
                      isActive
                        ? `${theme.badgeActive} ring-2 ring-offset-1 dark:ring-offset-[#121922]`
                        : `${theme.badgeBg} hover:opacity-80`
                    }`}
                  >
                    <span>{seg.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                        isActive
                          ? "bg-black/20 text-white"
                          : "bg-white/80 dark:bg-black/40 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {assignedCount} từ
                    </span>
                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    )}
                  </button>
                );
              })}

              {/* Nút thêm phân đoạn */}
              <button
                type="button"
                onClick={handleAddSegment}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#5B8267] hover:text-[#5B8267] hover:bg-[#5B8267]/5 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm phân đoạn</span>
              </button>
            </div>
          </div>

          {/* ── Interactive Japanese Sentence Flow ── */}
          <div className="space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <span>Câu gốc tiếng Nhật:</span>
                <span className="text-[11px] font-normal text-slate-400">
                  (Đang chọn: <strong className="text-slate-700 dark:text-white">{segments[activeSegmentIndex]?.name}</strong> • Ấn hoặc kéo chuột qua các từ để gán)
                </span>
              </label>
            </div>

            {/* Tokenized Flow */}
            <div
              className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#121922] shadow-inner select-none cursor-text transition-colors"
              onMouseLeave={() => {
                if (isMouseDown && dragStartIdx !== null && dragCurrentIdx !== null) {
                  const start = Math.min(dragStartIdx, dragCurrentIdx);
                  const end = Math.max(dragStartIdx, dragCurrentIdx);
                  setAssignedSegmentOfToken((prev) => {
                    const next = [...prev];
                    for (let i = start; i <= end; i++) {
                      next[i] = activeSegmentIndex;
                    }
                    return next;
                  });
                }
                setIsMouseDown(false);
                setDragStartIdx(null);
                setDragCurrentIdx(null);
              }}
            >
              <div className="flex flex-wrap items-center gap-y-2 gap-x-1.5 font-japanese text-[17px] sm:text-[18px] leading-loose">
                {tokenBreakpoints.map((bp, idx) => {
                  const assignedSegIdx = assignedSegmentOfToken[idx];
                  const hasAssigned = assignedSegIdx !== null && assignedSegIdx !== undefined;
                  const assignedTheme = hasAssigned
                    ? SEGMENT_COLOR_THEMES[assignedSegIdx % SEGMENT_COLOR_THEMES.length]
                    : null;

                  // Kiểm tra xem token này có nằm trong vùng đang kéo chuột hay không
                  const isInDrag =
                    isMouseDown &&
                    dragStartIdx !== null &&
                    dragCurrentIdx !== null &&
                    idx >= Math.min(dragStartIdx, dragCurrentIdx) &&
                    idx <= Math.max(dragStartIdx, dragCurrentIdx);

                  // Kiểm tra xem token có thuộc Learning Unit nào không
                  const tokenLus = mappedLearningUnits.filter(
                    (m) => !(bp.charEndIndex <= m.startChar || bp.charStartIndex >= m.endChar)
                  );
                  const isTokenInLu = tokenLus.length > 0;

                  return (
                    <span
                      key={idx}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setIsMouseDown(true);
                        setDragStartIdx(idx);
                        setDragCurrentIdx(idx);
                        setErrorMessage(null);
                      }}
                      onMouseEnter={() => {
                        if (isMouseDown) {
                          setDragCurrentIdx(idx);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-medium relative select-none transition-all cursor-pointer ${
                        isInDrag
                          ? activeTheme.tokenDragging
                          : hasAssigned && assignedTheme
                            ? assignedTheme.tokenAssigned
                            : "bg-white dark:bg-[#1a2332] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:border-slate-400"
                      }`}
                      title={`"${bp.surface}"${
                        hasAssigned ? ` • [Thuộc ${segments[assignedSegIdx!]?.name}]` : " • [Chưa gán]"
                      }${isTokenInLu ? ` • [Đơn vị học tập: ${tokenLus.map((l) => l.expression).join(", ")}]` : ""}`}
                    >
                      <span>{bp.surface}</span>

                      {/* Huy hiệu nhỏ hiển thị phân đoạn đã gán */}
                      {hasAssigned && (
                        <span
                          className={`text-[9px] px-1 py-0.2 rounded font-sans font-bold leading-none ${assignedTheme?.pillTag}`}
                        >
                          P{assignedSegIdx! + 1}
                        </span>
                      )}

                      {/* Điểm đuôi câu hợp lệ (dấu chấm xanh nhỏ ở góc trên) */}
                      {bp.isValidEnding && (
                        <span
                          className="absolute -top-1 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#121922] shadow-xs"
                          title="Điểm ngắt đuôi câu hợp lệ (です/ます/dấu câu)"
                        />
                      )}

                      {/* Chỉ báo Đơn vị học tập (dấu chấm teal ở góc dưới) */}
                      {isTokenInLu && (
                        <span
                          className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-teal-500 ring-1 ring-white dark:ring-[#121922] shadow-2xs"
                          title={`Thuộc Đơn vị học tập: ${tokenLus.map((l) => l.expression).join(", ")}`}
                        />
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Cảnh báo nếu có Đơn vị học tập bị cắt chia đôi */}
          {slicedLearningUnits.length > 0 && (
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                Các Đơn vị học tập bị ngắt đôi:{" "}
                <strong>{slicedLearningUnits.map((u) => `「${u.expression}」`).join(", ")}</strong>.
                Các từ này sẽ tự động được gỡ bỏ khỏi phân đoạn do không còn nằm trọn vẹn.
              </span>
            </div>
          )}

          {/* ── Danh sách chi tiết các phân đoạn đã tạo ── */}
          <div className="space-y-3 pt-1">
            <label className="font-semibold text-slate-700 dark:text-slate-200 text-xs block">
              Chi tiết các phân đoạn sau khi tách ({segments.length} phân đoạn):
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {segmentDetails.map((part, idx) => {
                const isActive = activeSegmentIndex === idx;
                const theme = part.theme;

                return (
                  <div
                    key={part.id}
                    onClick={() => setActiveSegmentIndex(idx)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                      isActive ? theme.activeCard : theme.inactiveCard
                    }`}
                  >
                    <div className="space-y-2.5">
                      {/* Card Header */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${theme.badgeBg}`}
                          >
                            {part.name} (#{cueSequence + idx})
                          </span>
                          {isActive && (
                            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                              Đang gán
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="font-mono text-[10.5px] text-slate-500">
                            {part.assignedTokenIndices.length > 0
                              ? `${formatDisplayTime(secondsToTimeSpan(part.startTimeSec))} → ${formatDisplayTime(secondsToTimeSpan(part.endTimeSec))}`
                              : "--:-- → --:--"}
                          </span>

                          {segments.length > 2 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveSegment(idx);
                              }}
                              title="Xóa phân đoạn này"
                              className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors ml-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Japanese Text */}
                      <div className="p-2.5 rounded-lg bg-white/70 dark:bg-[#16202a] border border-slate-200/80 dark:border-slate-800">
                        {part.text ? (
                          <p className="font-japanese font-bold text-sm text-slate-800 dark:text-white leading-relaxed">
                            {part.text}
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                            Chưa có từ nào — Ấn vào đây rồi bôi đen các từ ở trên để gán
                          </p>
                        )}
                      </div>

                      {/* Vietnamese Translation (Chỉ hiện khi video Đang kiểm duyệt hoặc Sẵn sàng) */}
                      {canShowVietnameseSubtitle && (
                        <div className="space-y-1">
                          <label className="text-[10.5px] font-semibold text-slate-500">
                            Bản dịch {part.name}: <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={part.customMeaning}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSegments((prev) =>
                                prev.map((s, sIdx) => (sIdx === idx ? { ...s, customMeaning: val } : s))
                              );
                              setErrorMessage(null);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            placeholder={`Nhập bản dịch cho ${part.name.toLowerCase()}...`}
                            className={`w-full px-2.5 py-1.5 text-xs rounded-lg border bg-white dark:bg-[#16202a] text-slate-800 dark:text-white focus:outline-none ${
                              !part.customMeaning.trim()
                                ? "border-red-500/70 dark:border-red-500/70 focus:border-red-500"
                                : `border-slate-200 dark:border-slate-700 ${theme.borderFocus}`
                            }`}
                          />
                          {!part.customMeaning.trim() && (
                            <p className="text-[10.5px] font-medium text-red-500 dark:text-red-400">
                              Bản dịch phân đoạn không được để trống.
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Preserved Learning Units */}
                    <div className="pt-2 border-t border-dashed border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#7ba989] flex items-center gap-1">
                          <BookOpen className="w-3 h-3" />
                          Đơn vị học tập giữ lại ({part.learningUnits.length}):
                        </span>
                      </div>

                      {part.learningUnits.length > 0 ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {part.learningUnits.map(({ lu, expression, reading, jlptLevel, meaning }, lIdx) => (
                            <span
                              key={`${lu.id || lIdx}-p${idx}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-japanese bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 font-semibold shadow-2xs"
                              title={meaning ? `Nghĩa: ${meaning}` : undefined}
                            >
                              <span>{expression}</span>
                              {reading && reading !== expression && (
                                <span className="text-[9px] opacity-75">({reading})</span>
                              )}
                              <span className="text-[8.5px] px-1 py-0.2 rounded bg-[#5B8267] text-white font-sans font-bold">
                                {jlptLevel}
                              </span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[10.5px] text-slate-400 dark:text-slate-500 italic">
                          Không có đơn vị học tập nào trong phân đoạn này
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Lỗi cảnh báo nếu có */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* ── Modal Footer ── */}
        <div className="p-3.5 sm:p-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#16202a] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
          >
            Hủy bỏ
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting || isMissingCharacterRole || Boolean(validationError)}
            title={
              isMissingCharacterRole
                ? "Hãy phân vai nhân vật trước khi tách phân đoạn"
                : validationError || undefined
            }
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-all ${
              isSubmitting || isMissingCharacterRole || Boolean(validationError)
                ? "bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed opacity-60"
                : "bg-[#5B8267] hover:bg-[#476852] text-white active:scale-98 cursor-pointer"
            }`}
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Đang tách {segments.length} phân đoạn...</span>
              </>
            ) : (
              <>
                <Scissors className="w-3.5 h-3.5" />
                <span>Xác nhận tách thành {segments.length} phân đoạn</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
