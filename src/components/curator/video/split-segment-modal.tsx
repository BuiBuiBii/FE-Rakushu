"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Scissors,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import {
  TranscriptLineDetail,
  TranscriptItem,
  TranscriptBunsetsu,
  TranscriptLearningUnit,
  TranscriptSpeaker,
  CreateTranscriptItemDto,
  CreateTranscriptSegmentRequest,
} from "@/types/curator-transcript";
import {
  tokenizeJapaneseSegment,
  formatDisplayTime,
  secondsToTimeSpan,
  timeSpanToSeconds,
  redistributeTimestampsEvenly,
} from "@/services/kuromoji-service";
import { SubtitleCue } from "@/components/curator/video/types";

export interface SplitSegmentData {
  firstPart: {
    text: string;
    subtitleText: string;
    startTime: string;
    endTime: string;
    transcriptItems: TranscriptItem[];
    bunsetsus: TranscriptBunsetsu[];
    learningUnits: TranscriptLearningUnit[];
  };
  secondPart: {
    text: string;
    subtitleText: string;
    startTime: string;
    endTime: string;
    transcriptItems: TranscriptItem[];
    bunsetsus: TranscriptBunsetsu[];
    learningUnits: TranscriptLearningUnit[];
  };
  speaker: TranscriptSpeaker;
  originalCueId: string;
  originalSequence: number;
}

interface SplitSegmentModalProps {
  isOpen: boolean;
  cue: SubtitleCue;
  cueSequence: number;
  onClose: () => void;
  onConfirmSplit: (splitData: SplitSegmentData) => Promise<void>;
  isProcessing?: boolean;
}

// Các mẫu đuôi câu chuẩn trong tiếng Nhật (kết thúc vị ngữ hoặc dấu câu)
const VALID_ENDING_PATTERNS = [
  // Đuôi Desu và biến thể
  "です",
  "でした",
  "でしょう",
  "ではありません",
  "じゃありません",
  "ではない",
  "じゃない",
  // Đuôi Masu và biến thể
  "ます",
  "ました",
  "ません",
  "ましょう",
  "ませ",
  "ませんでした",
  // Đuôi mệnh đề điều kiện, liên từ phổ biến có thể ngắt câu
  "から",
  "ので",
  "けど",
  "けれど",
  "けれども",
  "が",
  // Dấu câu tiếng Nhật & quốc tế
  "。",
  "、",
  "？",
  "！",
  "?",
  "!",
];

/**
 * Kiểm tra xem một chuỗi kết thúc có phải là đuôi kết thúc hợp lệ hay không
 */
function isValidSentenceEnding(subText: string): boolean {
  const trimmed = subText.trim();
  if (!trimmed) return false;
  return VALID_ENDING_PATTERNS.some((pat) => trimmed.endsWith(pat));
}

export function SplitSegmentModal({
  isOpen,
  cue,
  cueSequence,
  onClose,
  onConfirmSplit,
  isProcessing = false,
}: SplitSegmentModalProps) {
  const [hasMounted, setHasMounted] = useState<boolean>(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const rawText = cue.japaneseText || "";
  const rawMeaning = cue.vietnameseMeaning || "";
  const cueStartSec = cue.startTime;
  const cueEndSec = cue.endTime;
  const totalDuration = Math.max(0.2, cueEndSec - cueStartSec);

  // Danh sách items hiện tại của cue
  const originalItems: TranscriptItem[] = useMemo(() => {
    return (
      cue.transcriptItems ||
      cue.originalSegment?.transcriptItems ||
      []
    );
  }, [cue]);

  // Danh sách các token phân rã từ câu để chọn điểm cắt (Snap-to-token)
  const tokenBreakpoints = useMemo(() => {
    if (originalItems.length > 0) {
      let cumulativeText = "";
      return originalItems.map((item, idx) => {
        cumulativeText += item.surface || item.text || "";
        const itemEndSec = item.endTime ? timeSpanToSeconds(item.endTime) : cueStartSec + ((idx + 1) / originalItems.length) * totalDuration;
        const itemStartSec = item.startTime ? timeSpanToSeconds(item.startTime) : cueStartSec + (idx / originalItems.length) * totalDuration;

        return {
          index: idx,
          surface: item.surface || item.text || "",
          charEndIndex: cumulativeText.length,
          cumulativeText,
          itemStartSec,
          itemEndSec,
          isValidEnding: isValidSentenceEnding(cumulativeText),
        };
      });
    }

    // Fallback nếu chưa có transcript items: tách theo từng ký tự
    return Array.from(rawText).map((char, idx) => {
      const cumulativeText = rawText.slice(0, idx + 1);
      const frac = (idx + 1) / rawText.length;
      return {
        index: idx,
        surface: char,
        charEndIndex: idx + 1,
        cumulativeText,
        itemStartSec: cueStartSec,
        itemEndSec: cueStartSec + frac * totalDuration,
        isValidEnding: isValidSentenceEnding(cumulativeText),
      };
    });
  }, [originalItems, rawText, cueStartSec, totalDuration]);

  // Tìm điểm cắt hợp lệ mặc định (ưu tiên điểm có 'です' / 'ます' / dấu '。' hoặc '、' ở khoảng giữa câu)
  const defaultCutIndex = useMemo(() => {
    if (tokenBreakpoints.length <= 1) return 0;
    // Tìm điểm kết thúc hợp lệ nằm trong khoảng 30% đến 80% câu
    const validPoints = tokenBreakpoints
      .map((bp, idx) => ({ bp, idx }))
      .filter(
        ({ bp, idx }) =>
          bp.isValidEnding &&
          idx < tokenBreakpoints.length - 1 &&
          idx >= 0
      );

    if (validPoints.length > 0) {
      // Chọn điểm gần chính giữa nhất
      const mid = Math.floor(tokenBreakpoints.length / 2);
      validPoints.sort((a, b) => Math.abs(a.idx - mid) - Math.abs(b.idx - mid));
      return validPoints[0].idx;
    }

    // Nếu không có đuôi 'です'/'ます' rõ ràng, chọn điểm giữa câu
    return Math.max(0, Math.floor(tokenBreakpoints.length / 2) - 1);
  }, [tokenBreakpoints]);

  // Vị trí điểm cắt hiện tại (index của token kết thúc của phân đoạn 1)
  const [selectedTokenIndex, setSelectedTokenIndex] = useState<number>(defaultCutIndex);
  const [customMeaning1, setCustomMeaning1] = useState<string>("");
  const [customMeaning2, setCustomMeaning2] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMouseDown, setIsMouseDown] = useState<boolean>(false);

  // Lắng nghe sự kiện nhả chuột trên toàn màn hình để kết thúc thao tác bôi đen
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      setIsMouseDown(false);
    };
    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, []);

  // Cập nhật lại khi mở modal
  useEffect(() => {
    setSelectedTokenIndex(defaultCutIndex);
    setErrorMessage(null);
    setCustomMeaning1(rawMeaning);
    setCustomMeaning2("");
  }, [defaultCutIndex, rawMeaning, isOpen]);

  // Token được chọn hiện tại
  const currentCutBp = tokenBreakpoints[selectedTokenIndex] || tokenBreakpoints[0];

  // Tính toán chuỗi văn bản cho 2 phần
  const part1Text = useMemo(() => {
    if (!currentCutBp) return "";
    return rawText.slice(0, currentCutBp.charEndIndex).trim();
  }, [rawText, currentCutBp]);

  const part2Text = useMemo(() => {
    if (!currentCutBp) return "";
    return rawText.slice(currentCutBp.charEndIndex).trim();
  }, [rawText, currentCutBp]);

  // Thời gian cắt
  const splitTimestampSec = useMemo(() => {
    if (!currentCutBp) return cueStartSec + totalDuration / 2;
    // Mốc kết thúc của part 1 = mốc bắt đầu của part 2
    let cutTime = currentCutBp.itemEndSec;
    // Đảm bảo không vượt quá phạm vi [cueStartSec, cueEndSec]
    cutTime = Math.max(cueStartSec + 0.1, Math.min(cueEndSec - 0.1, cutTime));
    return cutTime;
  }, [currentCutBp, cueStartSec, cueEndSec, totalDuration]);

  // Kiểm tra tính hợp lệ của điểm cắt theo quy tắc:
  // "từ đó phải kéo hết đến đoạn です và ます hoặc dấu câu"
  const isCutValid = useMemo(() => {
    if (!part1Text || !part2Text) return false;
    return isValidSentenceEnding(part1Text);
  }, [part1Text, part2Text]);

  // Xác nhận tách segment
  const handleConfirm = async () => {
    if (!isCutValid) {
      setErrorMessage(
        "Điểm ngắt chưa kết thúc ở đuôi câu hoặc vị ngữ hợp lệ! Vui lòng kéo hết đến đoạn 「です」, 「ます」 hoặc dấu câu (「。」, 「、」, 「？」)."
      );
      return;
    }

    if (!part1Text.trim() || !part2Text.trim()) {
      setErrorMessage("Không thể tách khi một trong hai phân đoạn bị trống!");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const part1StartSpan = secondsToTimeSpan(cueStartSec);
      const part1EndSpan = secondsToTimeSpan(splitTimestampSec);
      const part2StartSpan = secondsToTimeSpan(splitTimestampSec);
      const part2EndSpan = secondsToTimeSpan(cueEndSec);

      // Phân rã lại Kuromoji cho 2 phần để đảm bảo đủ Tokens & Bunsetsus
      const [tokenized1, tokenized2] = await Promise.all([
        tokenizeJapaneseSegment(part1Text, part1StartSpan, part1EndSpan).catch(() => null),
        tokenizeJapaneseSegment(part2Text, part2StartSpan, part2EndSpan).catch(() => null),
      ]);

      // Lấy items phân đoạn và luôn redistribute timestamps để đảm bảo không bị StartTime > EndTime
      let finalItems1: TranscriptItem[] = [];
      if (tokenized1?.items && tokenized1.items.length > 0) {
        finalItems1 = redistributeTimestampsEvenly(tokenized1.items, part1StartSpan, part1EndSpan);
      } else if (originalItems.length > 0) {
        const sliced = originalItems.slice(0, selectedTokenIndex + 1);
        finalItems1 = redistributeTimestampsEvenly(sliced, part1StartSpan, part1EndSpan);
      }

      let finalItems2: TranscriptItem[] = [];
      if (tokenized2?.items && tokenized2.items.length > 0) {
        finalItems2 = redistributeTimestampsEvenly(tokenized2.items, part2StartSpan, part2EndSpan);
      } else if (originalItems.length > 0) {
        const sliced = originalItems.slice(selectedTokenIndex + 1);
        finalItems2 = redistributeTimestampsEvenly(sliced, part2StartSpan, part2EndSpan);
      }

      const splitPayload: SplitSegmentData = {
        firstPart: {
          text: part1Text,
          subtitleText: customMeaning1.trim(),
          startTime: part1StartSpan,
          endTime: part1EndSpan,
          transcriptItems: finalItems1,
          bunsetsus: tokenized1?.bunsetsus || [],
          learningUnits: tokenized1?.suggestedLearningUnits || [],
        },
        secondPart: {
          text: part2Text,
          subtitleText: customMeaning2.trim(),
          startTime: part2StartSpan,
          endTime: part2EndSpan,
          transcriptItems: finalItems2,
          bunsetsus: tokenized2?.bunsetsus || [],
          learningUnits: tokenized2?.suggestedLearningUnits || [],
        },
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

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#141d26] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal Header ── */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#16202a] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] font-bold flex items-center justify-center shrink-0 border border-[#5B8267]/25">
              <Scissors className="w-4 h-4" />
            </span>
            <div className="truncate">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white truncate flex items-center gap-2">
                <span>Tách phân đoạn phụ đề</span>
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
          {/* ── Visual Token Sentence Display with Interactive Cut Marker ── */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <span>Chọn điểm cắt trong câu:</span>
                <span className="text-[11px] font-normal text-slate-400">
                  (Dùng chuột kéo bôi đen từ đầu câu đến vị trí muốn ngắt)
                </span>
              </label>

              {isCutValid ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  <CheckCircle2 className="w-3 h-3" />
                  Điểm cắt hợp lệ
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
                  <AlertTriangle className="w-3 h-3" />
                  Chưa đến đuôi câu hợp lệ (です/ます/。)
                </span>
              )}
            </div>

            {/* Tokenized Interactive Flow with Mouse Drag / Bôi đen */}
            <div
              className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#121922] shadow-inner select-none cursor-text transition-colors"
              onMouseLeave={() => setIsMouseDown(false)}
            >
              <div className="flex flex-wrap items-center leading-loose font-japanese text-[17px] sm:text-[18px]">
                {tokenBreakpoints.map((bp, idx) => {
                  const isPart1 = idx <= selectedTokenIndex;
                  const isCutHere = idx === selectedTokenIndex;
                  const isLastToken = idx === tokenBreakpoints.length - 1;
                  const isFirstToken = idx === 0;

                  // Tính bo góc liên tục cho vùng bôi đen (như text selection thực thụ)
                  let highlightRadius = "";
                  if (isPart1) {
                    if (isFirstToken && isCutHere) {
                      highlightRadius = "rounded-md";
                    } else if (isFirstToken) {
                      highlightRadius = "rounded-l-md";
                    } else if (isCutHere) {
                      highlightRadius = "rounded-r-md";
                    } else {
                      highlightRadius = "rounded-none";
                    }
                  }

                  return (
                    <React.Fragment key={idx}>
                      <span
                        onMouseDown={(e) => {
                          e.preventDefault();
                          if (!isLastToken) {
                            setIsMouseDown(true);
                            setSelectedTokenIndex(idx);
                            setErrorMessage(null);
                          }
                        }}
                        onMouseEnter={() => {
                          if (isMouseDown && !isLastToken) {
                            setSelectedTokenIndex(idx);
                            setErrorMessage(null);
                          }
                        }}
                        onClick={() => {
                          if (!isLastToken) {
                            setSelectedTokenIndex(idx);
                            setErrorMessage(null);
                          }
                        }}
                        className={`inline-block px-1.5 py-0.5 transition-all cursor-text font-medium relative select-none tracking-normal ${highlightRadius} ${
                          isLastToken
                            ? "opacity-50 cursor-not-allowed text-slate-400"
                            : isPart1
                              ? "bg-[#5B8267]/25 text-[#143d22] dark:bg-[#5B8267]/40 dark:text-emerald-100 font-semibold"
                              : "text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                        }`}
                        title={
                          isLastToken
                            ? "Không thể ngắt sau từ cuối cùng (phân đoạn 2 sẽ bị trống)"
                            : `Bôi đen đến: "${bp.surface}" (kết thúc phân đoạn 1 lúc ${formatDisplayTime(secondsToTimeSpan(bp.itemEndSec))})`
                        }
                      >
                        {bp.surface}

                        {/* Điểm ngắt câu hợp lệ badge (dấu chấm xanh tinh tế) */}
                        {bp.isValidEnding && !isLastToken && (
                          <span
                            className="absolute -top-1 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#121922] shadow-xs"
                            title="Điểm ngắt đuôi câu hợp lệ (です/ます/dấu câu)"
                          />
                        )}
                      </span>

                      {/* Cut Line Marker với hiệu ứng ✂ và vạch phân cách */}
                      {isCutHere && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 mx-1.5 rounded-md bg-amber-500 text-white text-[11px] font-sans font-bold shadow-xs select-none animate-pulse"
                          title={`Vị trí tách câu: ${formatDisplayTime(secondsToTimeSpan(splitTimestampSec))}`}
                        >
                          <Scissors className="w-3.5 h-3.5 rotate-90" />
                          <span>Tách</span>
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Preview 2 Phân đoạn sau khi Tách ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {/* Phân đoạn 1 (Thay thế vào vị trí sequence hiện tại) */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#121922] space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
                  Phân đoạn 1 (Vị trí #{cueSequence})
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {formatDisplayTime(secondsToTimeSpan(cueStartSec))} → {formatDisplayTime(secondsToTimeSpan(splitTimestampSec))}
                </span>
              </div>

              <div>
                <p className="font-japanese font-bold text-sm text-slate-800 dark:text-white leading-relaxed">
                  {part1Text || <span className="text-slate-400 italic">Trống</span>}
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[10.5px] font-semibold text-slate-500">
                  Bản dịch phân đoạn 1:
                </label>
                <input
                  type="text"
                  value={customMeaning1}
                  onChange={(e) => setCustomMeaning1(e.target.value)}
                  placeholder="Nhập bản dịch cho phần 1..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16202a] text-slate-800 dark:text-white focus:outline-none focus:border-[#5B8267]"
                />
              </div>
            </div>

            {/* Phân đoạn 2 (Đứng ngay trước sequence tiếp theo) */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#121922] space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                  Phân đoạn 2 (Vị trí #{cueSequence + 1})
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {formatDisplayTime(secondsToTimeSpan(splitTimestampSec))} → {formatDisplayTime(secondsToTimeSpan(cueEndSec))}
                </span>
              </div>

              <div>
                <p className="font-japanese font-bold text-sm text-slate-800 dark:text-white leading-relaxed">
                  {part2Text || <span className="text-slate-400 italic">Trống</span>}
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[10.5px] font-semibold text-slate-500">
                  Bản dịch phân đoạn 2:
                </label>
                <input
                  type="text"
                  value={customMeaning2}
                  onChange={(e) => setCustomMeaning2(e.target.value)}
                  placeholder="Nhập bản dịch cho phần 2..."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16202a] text-slate-800 dark:text-white focus:outline-none focus:border-[#5B8267]"
                />
              </div>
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
        <div className="p-3.5 sm:p-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#16202a] flex items-center justify-between gap-3">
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
            disabled={isSubmitting || !isCutValid}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer ${
              isSubmitting || !isCutValid
                ? "bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed opacity-60"
                : "bg-[#5B8267] hover:bg-[#476852] text-white active:scale-98"
            }`}
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Đang tách &amp; sắp xếp lại...</span>
              </>
            ) : (
              <>
                <Scissors className="w-3.5 h-3.5" />
                <span>Xác nhận tách thành 2 phân đoạn</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

