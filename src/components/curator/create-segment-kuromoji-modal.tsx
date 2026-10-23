"use client";

import React, { useState, useEffect } from "react";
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
 * Format số giây hoặc chuỗi TimeSpan thành dạng XX:XX (mm:ss)
 */
function formatToXX_XX(val: string | number | undefined | null): string {
  if (!val) return "00:00";
  let sec = 0;
  if (typeof val === "number") {
    sec = val;
  } else if (typeof val === "string") {
    sec = parseTimeToSeconds(val);
  }
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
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
    insertAfterId?: string;
  }) => Promise<void>;
  availableSpeakers: TranscriptSpeaker[];
  defaultStartTime?: string;
  defaultEndTime?: string;
  insertAfterId?: string;
  insertAfterSequence?: number;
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
}: CreateSegmentKuromojiModalProps) {
  const [text, setText] = useState("");
  const [subtitleText, setSubtitleText] = useState("");
  // Time inputs in XX:XX format
  const [startTimeInput, setStartTimeInput] = useState(() => formatToXX_XX(defaultStartTime));
  const [endTimeInput, setEndTimeInput] = useState(() => formatToXX_XX(defaultEndTime));

  // Sync when default times change or modal re-opens
  useEffect(() => {
    if (isOpen) {
      setStartTimeInput(formatToXX_XX(defaultStartTime));
      setEndTimeInput(formatToXX_XX(defaultEndTime));
    }
  }, [isOpen, defaultStartTime, defaultEndTime]);

  // Selected speaker
  const [selectedSpeakerLabel, setSelectedSpeakerLabel] = useState(
    availableSpeakers[0]?.speakerLabel || "spk_0"
  );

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
        "Văn bản không phải là chữ Nhật! Kuromoji chỉ phân rã các câu chứa chữ Nhật (Kanji, Hiragana hoặc Katakana)."
      );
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
      setLearningUnits(result.suggestedLearningUnits || []);
      setValidation(result.timestampValidation);
      setHasTokenized(true);
    } catch (err: any) {
      console.error("Lỗi phân rã Kuromoji:", err);
      setErrorMessage(err?.message || "Không thể phân rã từ bằng Kuromoji. Vui lòng kiểm tra lại văn bản.");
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
    if (!text.trim()) {
      setErrorMessage("Vui lòng nhập câu thoại tiếng Nhật!");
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
        finalLearningUnits = result.suggestedLearningUnits || [];
      }

      const chosenSpeaker =
        availableSpeakers.find((s) => s.speakerLabel === selectedSpeakerLabel) || {
          speakerLabel: selectedSpeakerLabel,
          id: null,
          name: null,
          japaneseName: null,
          themeColor: "#5B8267",
          avatarKey: null,
          description: null,
        };

      await onSave({
        text: text.trim(),
        subtitleText: subtitleText.trim(),
        startTime,
        endTime,
        speaker: chosenSpeaker,
        transcriptItems: finalItems,
        bunsetsus: finalBunsetsus,
        learningUnits: finalLearningUnits,
        insertAfterId,
      });

      onClose();
    } catch (err: any) {
      console.error("Lỗi tạo phân đoạn:", err);
      setErrorMessage("Có lỗi xảy ra khi tạo phân đoạn mới. Vui lòng thử lại!");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white dark:bg-[#151f28] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col">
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
                Tự động phân tích ngữ pháp, từ tố &amp; gợi ý từ vựng bằng Kuromoji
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
                  onChange={(e) => setStartTimeInput(e.target.value)}
                  placeholder="00:01"
                  className="w-full pl-8 pr-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Kết thúc (endTime)
              </label>
              <div className="relative">
                <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={endTimeInput}
                  onChange={(e) => setEndTimeInput(e.target.value)}
                  placeholder="00:04"
                  className="w-full pl-8 pr-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Người nói (Speaker)
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={selectedSpeakerLabel}
                  onChange={(e) => setSelectedSpeakerLabel(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-white dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                >
                  {availableSpeakers.map((spk) => (
                    <option key={spk.speakerLabel} value={spk.speakerLabel}>
                      {spk.speakerLabel} {spk.name ? `(${spk.name})` : ""}
                    </option>
                  ))}
                  <option value="spk_new">+ Thêm người nói mới</option>
                </select>
              </div>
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
                <span>Phân rã bằng Kuromoji</span>
              </button>
            </div>
            <textarea
              rows={2}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setHasTokenized(false);
              }}
              placeholder="Nhập câu tiếng Nhật (ví dụ: はじめまして、アンと申します。)"
              className="w-full p-3 rounded-xl text-base bg-white dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
            />
          </div>

          {/* Vietnamese Subtitle Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Bản dịch phụ đề tiếng Việt
            </label>
            <input
              type="text"
              value={subtitleText}
              onChange={(e) => setSubtitleText(e.target.value)}
              placeholder="Nhập bản dịch tiếng Việt (ví dụ: Rất vui được gặp bạn, tôi tên là An.)"
              className="w-full px-3 py-2.5 rounded-xl text-xs bg-white dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
            />
          </div>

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
                      ? "Phân rã Kuromoji thành công! Mốc thời gian hoàn toàn hợp lệ."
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
              {learningUnits.length > 0 && (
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
                            {lu.jlptLevel}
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
            <span>Định dạng thời gian: mm:ss (ví dụ: 00:01)</span>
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
              disabled={isSaving || !text.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#2d5638] text-white hover:bg-[#22442c] disabled:opacity-50 transition-all cursor-pointer shadow-sm"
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
    </div>
  );
}
