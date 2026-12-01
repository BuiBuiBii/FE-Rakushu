"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Layers,
  BookOpen,
  User,
  Plus,
  RefreshCw,
  Info,
  ListOrdered,
} from "lucide-react";
import {
  TranscriptLineDetail,
  TranscriptItem,
  TranscriptBunsetsu,
  TranscriptToken,
  TranscriptLearningUnit,
  TranscriptSpeaker,
  TimestampValidationResult,
} from "@/types/curator-transcript";
import {
  tokenizeJapaneseSegment,
  formatDisplayTime,
  redistributeTimestampsEvenly,
  timeSpanToSeconds,
  secondsToTimeSpan,
  isJapaneseText,
} from "@/services/kuromoji-service";

/**
 * Chuyển đổi định dạng mm:ss hoặc hh:mm:ss.ffffff sang số giây (number)
 */
function parseTimeToSeconds(val: string): number {
  if (!val) return 0;
  const parts = val.trim().split(":");
  if (parts.length === 2) {
    const mins = parseFloat(parts[0]) || 0;
    const secs = parseFloat(parts[1]) || 0;
    return mins * 60 + secs;
  }
  if (parts.length >= 3) {
    const hours = parseFloat(parts[0]) || 0;
    const mins = parseFloat(parts[1]) || 0;
    const secs = parseFloat(parts[2]) || 0;
    return hours * 3600 + mins * 60 + secs;
  }
  return parseFloat(val) || 0;
}

/**
 * Format số giây hoặc chuỗi TimeSpan thành dạng mm:ss.SS giống timestamp trong transcript (ví dụ: 00:06.51)
 */
function formatToXX_XX(val: string | number | undefined | null): string {
  if (val === undefined || val === null || val === "") return "00:00.00";
  const sec = typeof val === "number" ? val : parseTimeToSeconds(val);
  if (isNaN(sec) || sec < 0) return "00:00.00";
  const totalCentiseconds = Math.round(sec * 100);
  const mins = Math.floor(totalCentiseconds / 6000);
  const secs = Math.floor((totalCentiseconds % 6000) / 100);
  const cs = totalCentiseconds % 100;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

export interface ExistingCueSummary {
  id: string;
  startTime: number;
  endTime: number;
  japaneseText: string;
  vietnameseMeaning?: string;
}

interface CreateSegmentKuromojiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (newSegmentData: {
    text: string;
    subtitleText: string;
    startTime: string;
    endTime: string;
    speaker: TranscriptSpeaker;
    transcriptItems: TranscriptItem[];
    bunsetsus: TranscriptBunsetsu[];
    learningUnits: TranscriptLearningUnit[];
    sequence?: number;
    insertAfterId?: string;
  }) => Promise<void>;
  availableSpeakers: TranscriptSpeaker[];
  defaultStartTime?: string;
  defaultEndTime?: string;
  insertAfterId?: string;
  insertAfterSequence?: number;
  existingCues?: ExistingCueSummary[];
  videoDurationSeconds?: number;
  videoStatus?: string;
  onOpenAssignSpeaker?: () => void;
}

function isSpeakerUnassigned(spk?: TranscriptSpeaker | null, fallbackValue?: string): boolean {
  const name = (spk?.name || "").trim().toLowerCase();
  const label = (spk?.speakerLabel || fallbackValue || "").trim().toLowerCase();
  if (!spk) {
    return (
      !label ||
      label.startsWith("spk_") ||
      label === "unassigned" ||
      label === "chưa gán vai" ||
      label === "chưa gán"
    );
  }
  if (!name || name === "chưa gán vai" || name === "chưa gán" || name === "unassigned") {
    return true;
  }
  if (name.startsWith("spk_")) {
    return true;
  }
  return false;
}

export function CreateSegmentKuromojiModal({
  isOpen,
  onClose,
  onSave,
  availableSpeakers,
  defaultStartTime = "00:00:00.0000000",
  defaultEndTime = "00:00:03.0000000",
  insertAfterId,
  insertAfterSequence,
  existingCues,
  videoDurationSeconds,
  videoStatus,
  onOpenAssignSpeaker,
}: CreateSegmentKuromojiModalProps) {
  const canShowVietnameseSubtitle =
    videoStatus === "reviewing" || videoStatus === "approved";
  const [hasMounted, setHasMounted] = useState(false);
  useEffect(() => {
    setHasMounted(true);
  }, []);

  const [text, setText] = useState("");
  const [subtitleText, setSubtitleText] = useState("");
  const [hasTouchedSubtitle, setHasTouchedSubtitle] = useState(false);
  const isVietnameseSubtitleMissing = canShowVietnameseSubtitle && !subtitleText.trim();
  // Time inputs in XX:XX format
  const [startTimeInput, setStartTimeInput] = useState(() => formatToXX_XX(defaultStartTime));
  const [endTimeInput, setEndTimeInput] = useState(() => formatToXX_XX(defaultEndTime));

  // Lọc bỏ tùy chọn "Chưa gán vai" (unassigned) khỏi danh sách người nói
  const displaySpeakers = useMemo(() => {
    const filtered = (availableSpeakers || []).filter((spk) => {
      const name = (spk.name || "").trim().toLowerCase();
      const label = (spk.speakerLabel || "").trim().toLowerCase();
      const id = (spk.id || "").trim().toLowerCase();
      return (
        name !== "chưa gán vai" &&
        name !== "chưa gán" &&
        name !== "unassigned" &&
        label !== "unassigned" &&
        id !== "unassigned"
      );
    });
    return filtered.length > 0 ? filtered : availableSpeakers;
  }, [availableSpeakers]);

  // Selected speaker
  const [selectedSpeakerLabel, setSelectedSpeakerLabel] = useState(
    () => displaySpeakers[0]?.id || displaySpeakers[0]?.speakerLabel || availableSpeakers[0]?.id || availableSpeakers[0]?.speakerLabel || "spk_0"
  );

  const selectedSpeakerObj = useMemo(
    () =>
      displaySpeakers.find(
        (s) => (s.id || s.speakerLabel) === selectedSpeakerLabel
      ) ||
      availableSpeakers.find(
        (s) => (s.id || s.speakerLabel) === selectedSpeakerLabel
      ) ||
      null,
    [displaySpeakers, availableSpeakers, selectedSpeakerLabel]
  );

  const isSelectedSpeakerUnassigned = useMemo(
    () => isSpeakerUnassigned(selectedSpeakerObj, selectedSpeakerLabel),
    [selectedSpeakerObj, selectedSpeakerLabel]
  );

  // Placement & Sequence states
  const [placementMode, setPlacementMode] = useState<"after" | "before" | "end" | "start">(() => {
    if (insertAfterId) return "after";
    return "end";
  });

  const [targetCueId, setTargetCueId] = useState<string>(() => {
    if (insertAfterId) return insertAfterId;
    if (existingCues && existingCues.length > 0) return existingCues[existingCues.length - 1].id;
    return "";
  });

  // Sync when default times change or modal re-opens
  useEffect(() => {
    if (isOpen) {
      setHasTouchedSubtitle(false);
      setStartTimeInput(formatToXX_XX(defaultStartTime));
      setEndTimeInput(formatToXX_XX(defaultEndTime));

      const firstValid = displaySpeakers[0]?.id || displaySpeakers[0]?.speakerLabel;
      if (
        firstValid &&
        (!selectedSpeakerLabel ||
          !displaySpeakers.some((s) => (s.id || s.speakerLabel) === selectedSpeakerLabel))
      ) {
        setSelectedSpeakerLabel(firstValid);
      }

      if (insertAfterId) {
        setPlacementMode("after");
        setTargetCueId(insertAfterId);
      } else if (existingCues && existingCues.length > 0) {
        setPlacementMode("end");
        setTargetCueId(existingCues[existingCues.length - 1].id);
      } else {
        setPlacementMode("end");
        setTargetCueId("");
      }
    }
  }, [isOpen, defaultStartTime, defaultEndTime, insertAfterId, existingCues, displaySpeakers]);

  // Tính toán số thứ tự Sequence mục tiêu (luôn >= 1)
  const computedSequence = useMemo(() => {
    const list = existingCues || [];
    if (list.length === 0) return 1;

    if (placementMode === "start") return 1;
    if (placementMode === "end") return list.length + 1;

    const targetIdx = list.findIndex((c) => c.id === targetCueId);
    if (targetIdx === -1) {
      return list.length + 1;
    }

    if (placementMode === "after") {
      return targetIdx + 2; // Ví dụ sau câu index 0 (câu #1) thì thành sequence 2
    }
    if (placementMode === "before") {
      return targetIdx + 1; // Ví dụ trước câu index 0 (câu #1) thì thành sequence 1
    }

    return list.length + 1;
  }, [existingCues, placementMode, targetCueId]);

  // Xác định phân đoạn ngay trước vị trí dự kiến chèn (dùng để kiểm tra startTime không lùi hơn transcript trước)
  const previousCueInfo = useMemo(() => {
    const list = existingCues || [];
    if (list.length === 0 || placementMode === "start") return null;

    if (placementMode === "end") {
      return { cue: list[list.length - 1], sequence: list.length };
    }

    const targetIdx = list.findIndex((c) => c.id === targetCueId);
    if (targetIdx === -1) {
      return { cue: list[list.length - 1], sequence: list.length };
    }

    if (placementMode === "after") {
      return { cue: list[targetIdx], sequence: targetIdx + 1 };
    }

    if (placementMode === "before") {
      if (targetIdx <= 0) return null;
      return { cue: list[targetIdx - 1], sequence: targetIdx };
    }

    return null;
  }, [existingCues, placementMode, targetCueId]);

  // Kiểm tra hợp lệ startTime và endTime theo thời gian thực
  const timestampValidationErrors = useMemo(() => {
    const isValidTimeFormat = (raw: string) =>
      /^\d+:\d{1,2}(\.\d+)?$/.test(raw.trim()) ||
      /^\d+:\d{1,2}:\d{1,2}(\.\d+)?$/.test(raw.trim());

    let startError: string | null = null;
    let endError: string | null = null;

    const startFormatOk = isValidTimeFormat(startTimeInput);
    const endFormatOk = isValidTimeFormat(endTimeInput);

    const startSec = parseTimeToSeconds(startTimeInput);
    const endSec = parseTimeToSeconds(endTimeInput);
    const startCs = Math.round(startSec * 100);
    const endCs = Math.round(endSec * 100);

    if (!startFormatOk || Number.isNaN(startSec) || startSec < 0) {
      startError = "Định dạng startTime không hợp lệ (mm:ss.ms).";
    } else if (previousCueInfo) {
      const prevEndCs = Math.round(previousCueInfo.cue.endTime * 100);
      if (startCs <= prevEndCs) {
        startError =
          startCs === prevEndCs
            ? `startTime (${formatToXX_XX(startSec)}) không được trùng với endTime của phân đoạn trước #${previousCueInfo.sequence} (${formatToXX_XX(previousCueInfo.cue.endTime)}).`
            : `startTime (${formatToXX_XX(startSec)}) không được lùi hơn phân đoạn trước #${previousCueInfo.sequence} (${formatToXX_XX(previousCueInfo.cue.endTime)}).`;
      }
    }

    if (!endFormatOk || Number.isNaN(endSec) || endSec < 0) {
      endError = "Định dạng endTime không hợp lệ (mm:ss.ms).";
    } else if (videoDurationSeconds && videoDurationSeconds > 0) {
      const maxVideoCs = Math.round(videoDurationSeconds * 100);
      if (endCs > maxVideoCs) {
        endError = `endTime (${formatToXX_XX(endSec)}) không được vượt quá thời lượng video (${formatToXX_XX(videoDurationSeconds)}).`;
      }
    }

    const orderError =
      !startError && !endError && startCs >= endCs
        ? "Thời gian bắt đầu (startTime) phải nhỏ hơn thời gian kết thúc (endTime)."
        : null;

    return {
      startError,
      endError: endError || orderError,
      firstError: startError || endError || orderError,
    };
  }, [startTimeInput, endTimeInput, previousCueInfo, videoDurationSeconds]);

  // Hàm tự động căn chỉnh mốc thời gian theo câu được chọn
  const syncTimestampWithTargetCue = (cueId: string, mode: "after" | "before") => {
    const targetCue = existingCues?.find((c) => c.id === cueId);
    if (!targetCue) return;
    const maxDur = videoDurationSeconds && videoDurationSeconds > 0 ? videoDurationSeconds : null;

    if (mode === "after") {
      const startSec = (Math.round(targetCue.endTime * 100) + 1) / 100;
      const endSec = maxDur && startSec < maxDur ? Math.min(startSec + 3, maxDur) : startSec + 3;
      setStartTimeInput(formatToXX_XX(secondsToTimeSpan(startSec)));
      setEndTimeInput(formatToXX_XX(secondsToTimeSpan(endSec)));
    } else if (mode === "before") {
      const endSec = targetCue.startTime;
      const startSec = Math.max(0, endSec - 3);
      setStartTimeInput(formatToXX_XX(secondsToTimeSpan(startSec)));
      setEndTimeInput(formatToXX_XX(secondsToTimeSpan(endSec)));
    }
  };

  // Tokenization results
  const [isTokenizing, setIsTokenizing] = useState(false);
  const [hasTokenized, setHasTokenized] = useState(false);
  const [tokens, setTokens] = useState<TranscriptToken[]>([]);
  const [items, setItems] = useState<TranscriptItem[]>([]);
  const [bunsetsus, setBunsetsus] = useState<TranscriptBunsetsu[]>([]);
  const [learningUnits, setLearningUnits] = useState<TranscriptLearningUnit[]>([]);
  const [validation, setValidation] = useState<TimestampValidationResult | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  // ── Handler: Kuromoji Tokenize ──────────────────────────────────────────────
  const handleTokenize = async () => {
    if (!text.trim()) {
      setErrorMessage("Vui lòng nhập câu thoại tiếng Nhật trước khi phân rã!");
      return;
    }

    if (!isJapaneseText(text.trim())) {
      setErrorMessage(
        "Văn bản không phải là tiếng Nhật! Vui lòng nhập câu tiếng Nhật (chứa Hiragana, Katakana hoặc Kanji)."
      );
      return;
    }

    if (timestampValidationErrors.firstError) {
      setErrorMessage(timestampValidationErrors.firstError);
      return;
    }

    const startSec = parseTimeToSeconds(startTimeInput);
    const endSec = parseTimeToSeconds(endTimeInput);
    if (startSec >= endSec) {
      setErrorMessage("Thời gian bắt đầu (startTime) phải nhỏ hơn thời gian kết thúc (endTime)!");
      return;
    }

    const startTime = secondsToTimeSpan(startSec);
    const endTime = secondsToTimeSpan(endSec);

    try {
      setIsTokenizing(true);
      setErrorMessage(null);

      const result = await tokenizeJapaneseSegment(text.trim(), startTime, endTime);

      setTokens(result.tokens);
      setItems(result.items);
      setBunsetsus(result.bunsetsus);
      setLearningUnits([]);
      setValidation(result.timestampValidation);
      setHasTokenized(true);
    } catch (err: any) {
      console.error("Lỗi phân rã Kuromoji:", err);
      setErrorMessage(err?.message || "Không thể phân rã từ. Vui lòng kiểm tra lại văn bản.");
    } finally {
      setIsTokenizing(false);
    }
  };

  // ── Handler: Redistribute Timestamps ────────────────────────────────────────
  const handleAutoDistribute = () => {
    const startSec = parseTimeToSeconds(startTimeInput);
    const endSec = parseTimeToSeconds(endTimeInput);
    const startTime = secondsToTimeSpan(startSec);
    const endTime = secondsToTimeSpan(endSec);

    const updatedItems = redistributeTimestampsEvenly(items, startTime, endTime);
    setItems(updatedItems);

    const updatedTokens = tokens.map((t, idx) => {
      const correspondingItem = updatedItems[idx];
      return {
        ...t,
        startTime: correspondingItem?.startTime || t.startTime,
        endTime: correspondingItem?.endTime || t.endTime,
      };
    });
    setTokens(updatedTokens);

    setValidation({
      isValid: true,
      hasMissingTimestamps: false,
      missingItemCount: 0,
      errors: [],
      warnings: [],
      details: [],
    });
  };

  // ── Handler: Submit & Save ──────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (isSelectedSpeakerUnassigned) {
      setErrorMessage("Bạn hãy phân vai nhân vật trước khi tạo phân đoạn!");
      return;
    }

    if (!text.trim()) {
      setErrorMessage("Vui lòng nhập câu thoại tiếng Nhật!");
      return;
    }

    if (!isJapaneseText(text.trim())) {
      setErrorMessage(
        "Văn bản không phải là tiếng Nhật! Vui lòng nhập câu tiếng Nhật (chứa Hiragana, Katakana hoặc Kanji)."
      );
      return;
    }

    if (isVietnameseSubtitleMissing) {
      setHasTouchedSubtitle(true);
      setErrorMessage("Vui lòng nhập bản dịch phụ đề tiếng Việt!");
      return;
    }

    if (timestampValidationErrors.firstError) {
      setErrorMessage(timestampValidationErrors.firstError);
      return;
    }

    const startSec = parseTimeToSeconds(startTimeInput);
    const endSec = parseTimeToSeconds(endTimeInput);
    if (startSec >= endSec) {
      setErrorMessage("Thời gian bắt đầu phải nhỏ hơn thời gian kết thúc!");
      return;
    }

    const startTime = secondsToTimeSpan(startSec);
    const endTime = secondsToTimeSpan(endSec);

    try {
      setIsSaving(true);
      setErrorMessage(null);

      let finalItems = items;
      let finalBunsetsus = bunsetsus;
      let finalLearningUnits = learningUnits;

      // Nếu chưa bấm phân rã trước đó, tự động gọi Kuromoji tokenize
      if (!hasTokenized || finalItems.length === 0) {
        const result = await tokenizeJapaneseSegment(text.trim(), startTime, endTime);
        finalItems = result.items;
        finalBunsetsus = result.bunsetsus;
        finalLearningUnits = [];
      }

      const chosenSpeaker =
        displaySpeakers.find((s) => s.id === selectedSpeakerLabel || s.speakerLabel === selectedSpeakerLabel) ||
        availableSpeakers.find((s) => s.id === selectedSpeakerLabel || s.speakerLabel === selectedSpeakerLabel) || {
          speakerLabel: selectedSpeakerLabel,
          id: selectedSpeakerLabel,
          name: null,
          japaneseName: null,
          themeColor: "#5B8267",
          avatarKey: null,
          description: null,
        };

      await onSave({
        text: text.trim(),
        subtitleText: canShowVietnameseSubtitle ? subtitleText.trim() : "",
        startTime,
        endTime,
        speaker: chosenSpeaker,
        transcriptItems: finalItems,
        bunsetsus: finalBunsetsus,
        learningUnits: finalLearningUnits,
        sequence: computedSequence,
        insertAfterId: placementMode === "after" ? targetCueId : undefined,
      });

      onClose();
    } catch (err: any) {
      console.error("Lỗi tạo phân đoạn:", err);
      if (!isJapaneseText(text.trim())) {
        setErrorMessage(
          "Văn bản không phải là tiếng Nhật! Vui lòng nhập câu tiếng Nhật (chứa Hiragana, Katakana hoặc Kanji)."
        );
      } else {
        setErrorMessage(err?.message || "Có lỗi xảy ra khi tạo phân đoạn mới. Vui lòng thử lại!");
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen || !hasMounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Thêm phân đoạn thoại mới"
      className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
    >
      {/* Full screen backdrop: tràn viền 100% viewport */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-150 animate-in fade-in"
      />
      <div
        className="relative z-10 w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white dark:bg-[#151f28] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white/95 dark:bg-[#151f28]/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 flex items-center justify-center text-[#2d5638] dark:text-[#88be96]">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Thêm phân đoạn thoại mới</span>
                {insertAfterSequence !== undefined && (
                  <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono font-medium">
                    (Chèn sau #{insertAfterSequence})
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tự động phân tích ngữ pháp, từ tố &amp; cụm Bunsetsu
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 flex-1">
          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* ── Sequence & Placement Card ── */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#111822] border border-slate-200/90 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ListOrdered className="w-4 h-4 text-[#5B8267]" />
                <span>Vị trí số thứ tự phân đoạn (Sequence)</span>
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Số thứ tự tạo mới:</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#88be96] border border-[#5B8267]/30">
                  Sequence #{computedSequence}
                </span>
                {existingCues && existingCues.length > 0 && (
                  <span className="text-[10px] text-slate-400 font-mono">
                    / tổng {existingCues.length + 1}
                  </span>
                )}
              </div>
            </div>

            {existingCues && existingCues.length > 0 ? (
              <div className="space-y-2.5">
                {/* Placement Mode Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-white dark:bg-[#0a1016] border border-slate-200 dark:border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setPlacementMode("end");
                      const maxDur =
                        videoDurationSeconds && videoDurationSeconds > 0
                          ? videoDurationSeconds
                          : null;
                      if (existingCues && existingCues.length > 0) {
                        const lastCue = existingCues[existingCues.length - 1];
                        const startSec = (Math.round(lastCue.endTime * 100) + 1) / 100;
                        const endSec =
                          maxDur && startSec < maxDur
                            ? Math.min(startSec + 3, maxDur)
                            : startSec + 3;
                        setTargetCueId(lastCue.id);
                        setStartTimeInput(formatToXX_XX(startSec));
                        setEndTimeInput(formatToXX_XX(endSec));
                      } else {
                        setStartTimeInput("00:00.00");
                        setEndTimeInput(formatToXX_XX(maxDur ? Math.min(3, maxDur) : 3));
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all text-center cursor-pointer ${placementMode === "end"
                      ? "bg-[#5B8267] text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80"
                      }`}
                  >
                    Ở cuối danh sách
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlacementMode("after");
                      if (targetCueId) syncTimestampWithTargetCue(targetCueId, "after");
                    }}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all text-center cursor-pointer ${placementMode === "after"
                      ? "bg-[#5B8267] text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80"
                      }`}
                  >
                    Đứng sau câu...
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlacementMode("before");
                      if (targetCueId) syncTimestampWithTargetCue(targetCueId, "before");
                    }}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all text-center cursor-pointer ${placementMode === "before"
                      ? "bg-[#5B8267] text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80"
                      }`}
                  >
                    Đứng trước câu...
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlacementMode("start");
                      const firstStart = existingCues?.[0]?.startTime ?? 3;
                      const startEnd = firstStart > 0.1 ? Math.min(3, firstStart) : 3;
                      setStartTimeInput("00:00.00");
                      setEndTimeInput(formatToXX_XX(startEnd));
                    }}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all text-center cursor-pointer ${placementMode === "start"
                      ? "bg-[#5B8267] text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80"
                      }`}
                  >
                    Ở đầu câu (#1)
                  </button>
                </div>

                {/* Target Cue Dropdown if "after" or "before" */}
                {(placementMode === "after" || placementMode === "before") && (
                  <div className="flex items-center gap-2 pt-1">
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                      {placementMode === "after" ? "Đứng sau phân đoạn:" : "Đứng trước phân đoạn:"}
                    </label>
                    <select
                      value={targetCueId}
                      onChange={(e) => {
                        const newId = e.target.value;
                        setTargetCueId(newId);
                        syncTimestampWithTargetCue(newId, placementMode);
                      }}
                      className="flex-1 px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-[#0a1016] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267] truncate"
                    >
                      {existingCues.map((c, idx) => {
                        const startStr = formatToXX_XX(c.startTime);
                        const endStr = formatToXX_XX(c.endTime);
                        return (
                          <option key={c.id} value={c.id}>
                            #{idx + 1} [{startStr} → {endStr}]: {c.japaneseText}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                Video hiện chưa có câu thoại nào. Phân đoạn này sẽ được đặt làm câu đầu tiên (Sequence #1).
              </p>
            )}
          </div>

          {/* Time & Speaker Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Bắt đầu (startTime)
              </label>
              <div className="relative">
                <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={startTimeInput}
                  onChange={(e) => {
                    setStartTimeInput(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="00:00.00"
                  className={`w-full pl-8 pr-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-[#0e1720] border text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                    timestampValidationErrors.startError
                      ? "border-red-500 dark:border-red-500/80 focus:ring-red-400"
                      : "border-slate-200 dark:border-slate-800 focus:ring-[#5B8267]"
                  }`}
                />
              </div>
              {timestampValidationErrors.startError && (
                <p className="text-[11px] text-red-500 dark:text-red-400 flex items-start gap-1 font-medium mt-1.5">
                  <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                  <span>{timestampValidationErrors.startError}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Kết thúc (endTime)
                {videoDurationSeconds && videoDurationSeconds > 0 ? (
                  <span className="ml-1 font-mono text-[10px] text-slate-400">
                    (tối đa {formatToXX_XX(videoDurationSeconds)})
                  </span>
                ) : null}
              </label>
              <div className="relative">
                <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={endTimeInput}
                  onChange={(e) => {
                    setEndTimeInput(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="00:03.00"
                  className={`w-full pl-8 pr-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-[#0e1720] border text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                    timestampValidationErrors.endError
                      ? "border-red-500 dark:border-red-500/80 focus:ring-red-400"
                      : "border-slate-200 dark:border-slate-800 focus:ring-[#5B8267]"
                  }`}
                />
              </div>
              {timestampValidationErrors.endError && (
                <p className="text-[11px] text-red-500 dark:text-red-400 flex items-start gap-1 font-medium mt-1.5">
                  <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                  <span>{timestampValidationErrors.endError}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Người nói (Speaker)
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={selectedSpeakerLabel}
                  onChange={(e) => {
                    setSelectedSpeakerLabel(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  className={`w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-white dark:bg-[#0e1720] border text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                    isSelectedSpeakerUnassigned
                      ? "border-amber-500 dark:border-amber-500/80 focus:ring-amber-400"
                      : "border-slate-200 dark:border-slate-800 focus:ring-[#5B8267]"
                  }`}
                >
                  {displaySpeakers.map((spk) => {
                    const val = spk.id || spk.speakerLabel;
                    return (
                      <option key={val} value={val}>
                        {spk.name || spk.speakerLabel} {spk.japaneseName ? `(${spk.japaneseName})` : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
              {isSelectedSpeakerUnassigned && (
                <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                  <span className="flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span>Bạn hãy phân vai nhân vật trước.</span>
                  </span>
                  {onOpenAssignSpeaker && (
                    <button
                      type="button"
                      onClick={onOpenAssignSpeaker}
                      className="text-[11px] font-bold text-[#5B8267] dark:text-[#88be96] hover:underline shrink-0 cursor-pointer"
                    >
                      Phân vai ngay
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Japanese Text Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Câu phát ngôn tiếng Nhật gốc <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleTokenize}
                disabled={isTokenizing || !text.trim()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2d5638] text-white hover:bg-[#22442c] disabled:opacity-50 transition-all cursor-pointer shadow-2xs"
              >
                {isTokenizing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Phân rã</span>
              </button>
            </div>
            <textarea
              rows={2}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setHasTokenized(false);
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              placeholder="Nhập câu tiếng Nhật (ví dụ: はじめまして、アンと申します。)"
              className={`w-full p-3 rounded-xl text-base bg-white dark:bg-[#0e1720] border text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                text.trim() && !isJapaneseText(text.trim())
                  ? "border-red-400 dark:border-red-600 focus:ring-red-400"
                  : "border-slate-200 dark:border-slate-800 focus:ring-[#5B8267]"
              }`}
            />
            {text.trim() && !isJapaneseText(text.trim()) && (
              <p className="text-[11px] text-red-500 dark:text-red-400 flex items-center gap-1 font-medium pt-0.5">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>Văn bản không phải là tiếng Nhật (cần chứa Hiragana, Katakana hoặc Kanji).</span>
              </p>
            )}
          </div>

          {/* Vietnamese Subtitle Input (Chỉ hiện và bắt buộc nhập khi video Đang kiểm duyệt hoặc Sẵn sàng) */}
          {canShowVietnameseSubtitle && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Bản dịch phụ đề tiếng Việt <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={subtitleText}
                onChange={(e) => {
                  setSubtitleText(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                onBlur={() => setHasTouchedSubtitle(true)}
                placeholder="Nhập bản dịch tiếng Việt (ví dụ: Rất vui được gặp bạn, tôi tên là An.)"
                className={`w-full px-3 py-2.5 rounded-xl text-xs bg-white dark:bg-[#0e1720] border text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                  (hasTouchedSubtitle || text.trim().length > 0) && isVietnameseSubtitleMissing
                    ? "border-amber-500/80 dark:border-amber-500/70 focus:ring-amber-400"
                    : "border-slate-200 dark:border-slate-800 focus:ring-[#5B8267]"
                }`}
              />
              {(hasTouchedSubtitle || text.trim().length > 0) && isVietnameseSubtitleMissing && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium pt-0.5">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>Vui lòng nhập bản dịch phụ đề tiếng Việt (không được để trống).</span>
                </p>
              )}
            </div>
          )}

          {/* Tokenization Preview Section */}
          {hasTokenized && (
            <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800 animate-in fade-in">
              {/* Validation Status Bar */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  {validation?.isValid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  )}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {validation?.isValid
                      ? "Phân rã thành công! Mốc thời gian hoàn toàn hợp lệ."
                      : `Phát hiện ${validation?.missingItemCount || 0} từ cần kiểm tra mốc thời gian.`}
                  </span>
                </div>
                {!validation?.isValid && (
                  <button
                    type="button"
                    onClick={handleAutoDistribute}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 transition-colors cursor-pointer"
                  >
                    Tự động phân bổ đều mốc thời gian
                  </button>
                )}
              </div>

              {/* Bunsetsus & Tokens Preview */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Cụm Bunsetsu &amp; từ tố đã phân tích ({bunsetsus.length} cụm, {tokens.length} từ tố)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {bunsetsus.map((b) => (
                    <div
                      key={b.id}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] space-y-1.5 shadow-2xs"
                    >
                      <div className="text-[10px] font-mono text-slate-400">
                        Bunsetsu #{b.sequence}: <span className="font-bold text-slate-700 dark:text-slate-300">{b.text}</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {b.tokens.map((t) => (
                          <div
                            key={t.id}
                            className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-[#0e1720] border border-slate-200/80 dark:border-slate-800 text-center"
                          >
                            <div className="text-[9px] text-purple-600 dark:text-purple-400 font-mono">
                              {t.reading || ""}
                            </div>
                            <div className="font-bold text-xs text-slate-900 dark:text-white">
                              {t.surface}
                            </div>
                            <div className="text-[8px] text-emerald-700 dark:text-emerald-400">
                              {t.japanesePartOfSpeech?.code || ""}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Learning Units Preview */}
              {false && learningUnits.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-purple-500" />
                    <span>Đơn vị học tập gợi ý ({learningUnits.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {learningUnits.map((lu) => (
                      <span
                        key={lu.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 border border-purple-500/25"
                      >
                        <strong>{lu.tokenSurface || lu.knowledgeUnit?.expression}</strong>
                        {lu.reading && <span className="text-[10px] text-purple-600">[{lu.reading}]</span>}
                        {lu.meaningVi && <span className="text-[11px] text-slate-600 dark:text-slate-300">· {lu.meaningVi}</span>}
                        {lu.jlptLevel && (
                          <span className="px-1 py-0.2 rounded text-[9px] font-bold bg-purple-200 text-purple-800">
                            {typeof lu.jlptLevel === "string"
                              ? lu.jlptLevel
                              : lu.jlptLevel?.name || lu.jlptLevel?.code}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#151f28]/70">
          <div className="text-xs text-slate-400 flex items-center gap-1">
            <Info className="w-3.5 h-3.5" />
            <span>Định dạng thời gian: mm:ss.ms (ví dụ: 00:01.50)</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={
                isSaving ||
                !text.trim() ||
                isVietnameseSubtitleMissing ||
                isSelectedSpeakerUnassigned ||
                Boolean(timestampValidationErrors.firstError)
              }
              title={
                isSelectedSpeakerUnassigned
                  ? "Bạn hãy phân vai nhân vật trước khi tạo phân đoạn"
                  : isVietnameseSubtitleMissing
                    ? "Vui lòng nhập bản dịch phụ đề tiếng Việt"
                    : timestampValidationErrors.firstError || undefined
              }
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#2d5638] text-white transition-all shadow-sm ${
                isSaving ||
                !text.trim() ||
                isVietnameseSubtitleMissing ||
                isSelectedSpeakerUnassigned ||
                Boolean(timestampValidationErrors.firstError)
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-[#22442c] cursor-pointer"
              }`}
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang tạo phân đoạn...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tạo phân đoạn</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
