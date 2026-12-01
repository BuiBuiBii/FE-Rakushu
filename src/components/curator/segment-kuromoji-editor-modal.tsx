"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Layers,
  BookOpen,
  Languages,
  ArrowRight,
  RefreshCw,
  Plus,
  Trash2,
  Check,
  Info,
} from "lucide-react";
import {
  TranscriptLineDetail,
  TranscriptItem,
  TranscriptBunsetsu,
  TranscriptToken,
  TranscriptLearningUnit,
  TimestampValidationResult,
} from "@/types/curator-transcript";
import {
  tokenizeJapaneseSegment,
  formatDisplayTime,
  redistributeTimestampsEvenly,
  timeSpanToSeconds,
  isJapaneseText,
} from "@/services/kuromoji-service";

interface SegmentKuromojiEditorModalProps {
  segment: TranscriptLineDetail;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedData: {
    text: string;
    subtitleText: string;
    transcriptItems: TranscriptItem[];
    bunsetsus: TranscriptBunsetsu[];
    learningUnits: TranscriptLearningUnit[];
  }) => Promise<void>;
  onJumpToTime?: (sec: number) => void;
  videoStatus?: string;
}

export function SegmentKuromojiEditorModal({
  segment,
  isOpen,
  onClose,
  onSave,
  onJumpToTime,
  videoStatus,
}: SegmentKuromojiEditorModalProps) {
  const canShowVietnameseSubtitle = videoStatus
    ? videoStatus === "reviewing" || videoStatus === "approved"
    : true;
  const [hasMounted, setHasMounted] = useState<boolean>(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Input states
  const [text, setText] = useState(segment.text);
  const [subtitleText, setSubtitleText] = useState(segment.subtitle?.text || "");
  const isVietnameseEmpty = canShowVietnameseSubtitle && !subtitleText.trim();

  // Tokenization states
  const [isTokenizing, setIsTokenizing] = useState(false);
  const [tokens, setTokens] = useState<TranscriptToken[]>(
    segment.bunsetsus?.flatMap((b) => b.tokens) || []
  );
  const [items, setItems] = useState<TranscriptItem[]>(segment.transcriptItems || []);
  const [bunsetsus, setBunsetsus] = useState<TranscriptBunsetsu[]>(segment.bunsetsus || []);
  const [learningUnits, setLearningUnits] = useState<TranscriptLearningUnit[]>(
    segment.learningUnits || []
  );

  // Validation state
  const [validation, setValidation] = useState<TimestampValidationResult | null>(null);
  const [hasTokenized, setHasTokenized] = useState(false);
  const [lastTokenizedText, setLastTokenizedText] = useState(() => (segment.text || "").trim());
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // New Learning Unit inputs
  const [newWord, setNewWord] = useState("");
  const [newReading, setNewReading] = useState("");
  const [newMeaning, setNewMeaning] = useState("");

  if (!isOpen) return null;

  // ── Tokenize Handler using Kuromoji ─────────────────────────────────────────
  const handleTokenize = async () => {
    if (!text.trim()) return;
    setSaveError(null);

    // Validate nếu không phải là chữ Nhật thì không phân rã
    if (!isJapaneseText(text.trim())) {
      setSaveError(
        "Văn bản không phải là chữ Nhật! Hệ thống chỉ phân rã các câu chứa chữ Nhật (Kanji, Hiragana hoặc Katakana)."
      );
      return;
    }

    try {
      setIsTokenizing(true);

      const result = await tokenizeJapaneseSegment(text.trim(), segment.startTime, segment.endTime);

      setTokens(result.tokens);
      setItems(result.items);
      setBunsetsus(result.bunsetsus);
      setValidation(result.timestampValidation);
      setHasTokenized(true);
      setLastTokenizedText(text.trim());

      // Cập nhật danh sách Learning Units gợi ý mới
      if (result.suggestedLearningUnits.length > 0) {
        // Gộp những từ chưa có trong danh sách hiện tại
        const existingWords = new Set(learningUnits.map((lu) => lu.tokenSurface));
        const newUnits = result.suggestedLearningUnits.filter((u) => !existingWords.has(u.tokenSurface));
        setLearningUnits([...learningUnits, ...newUnits]);
      }
    } catch (err: any) {
      console.error("Lỗi phân rã Kuromoji:", err);
      setSaveError(err?.message || "Không thể phân rã từ. Vui lòng kiểm tra lại văn bản.");
    } finally {
      setIsTokenizing(false);
    }
  };

  // ── Auto Redistribute Timestamps ───────────────────────────────────────────
  const handleAutoDistribute = () => {
    const updatedItems = redistributeTimestampsEvenly(items, segment.startTime, segment.endTime);
    setItems(updatedItems);

    // Cập nhật lại tokens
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

  // ── Save Changes ───────────────────────────────────────────────────────────
  const handleSave = async () => {
    const trimmedText = text.trim();
    if (!trimmedText) {
      setSaveError("Vui lòng nhập câu thoại tiếng Nhật!");
      return;
    }

    if (!isJapaneseText(trimmedText)) {
      setSaveError(
        "Văn bản không phải là tiếng Nhật! Vui lòng nhập câu tiếng Nhật (chứa Hiragana, Katakana hoặc Kanji)."
      );
      return;
    }

    if (isVietnameseEmpty) {
      setSaveError("Vui lòng nhập bản dịch phụ đề tiếng Việt (không được để trống)!");
      return;
    }

    try {
      setIsSaving(true);
      setSaveError(null);

      let finalItems = items;
      let finalBunsetsus = bunsetsus;

      if (trimmedText !== lastTokenizedText || finalItems.length === 0) {
        const result = await tokenizeJapaneseSegment(
          trimmedText,
          segment.startTime,
          segment.endTime
        );
        finalItems = result.items;
        finalBunsetsus = result.bunsetsus;
        setTokens(result.tokens);
        setItems(finalItems);
        setBunsetsus(finalBunsetsus);
        setLastTokenizedText(trimmedText);
      }

      // Ép curator kiểm tra timestamp: nếu có item nào chưa có timestamp thì ngăn chặn
      const missingTimestamps = finalItems.filter((it) => !it.startTime || !it.endTime);
      if (missingTimestamps.length > 0) {
        setSaveError(
          `Có ${missingTimestamps.length} từ chưa có mốc timestamp! Bạn bắt buộc phải gán timestamp cho từng từ trước khi hoàn tất lưu.`
        );
        return;
      }

      await onSave({
        text: trimmedText,
        subtitleText: subtitleText.trim(),
        transcriptItems: finalItems,
        bunsetsus: finalBunsetsus,
        learningUnits,
      });

      onClose();
    } catch (err) {
      console.error("Lỗi khi lưu phân rã segment:", err);
      setSaveError("Có lỗi xảy ra khi lưu nội dung segment.");
    } finally {
      setIsSaving(false);
    }
  };

  // ── Learning Unit Add/Remove ───────────────────────────────────────────────
  const handleAddCustomLearningUnit = () => {
    if (!newWord.trim() || !newMeaning.trim()) return;
    const normWord = newWord.trim().toLowerCase();
    const isDuplicate = learningUnits.some((u) => {
      const expr = (u.knowledgeUnit?.expression || u.expression || u.tokenSurface || "")
        .trim()
        .toLowerCase();
      return expr === normWord;
    });
    if (isDuplicate) {
      setSaveError(`Đã có từ「${newWord.trim()}」trong phân đoạn này rồi, không thể thêm vào.`);
      return;
    }
    setSaveError(null);
    const newLu: TranscriptLearningUnit = {
      id: `lu-custom-${Date.now()}`,
      tokenSurface: newWord.trim(),
      reading: newReading.trim() || newWord.trim(),
      meaningVi: newMeaning.trim(),
      jlptLevel: "N5",
      pos: "Từ vựng",
      isApproved: true,
    };
    setLearningUnits([...learningUnits, newLu]);
    setNewWord("");
    setNewReading("");
    setNewMeaning("");
  };

  const handleRemoveLearningUnit = (id: string) => {
    setLearningUnits(learningUnits.filter((u) => u.id !== id));
  };

  if (!isOpen || !hasMounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chỉnh sửa Cụm Phát ngôn & Phân rã Kuromoji Tokenizer"
      className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
    >
      {/* Full screen backdrop: tràn viền 100% viewport */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-150 animate-in fade-in"
      />

      <div
        className="relative z-10 w-full max-w-4xl max-h-[92vh] flex flex-col bg-white dark:bg-[#151f28] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal Header ── */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101720]">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989]">
                  Segment #{segment.sequence}
                </span>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {formatDisplayTime(segment.startTime)} → {formatDisplayTime(segment.endTime)}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                Chỉnh sửa Cụm Phát ngôn &amp; Phân rã Kuromoji Tokenizer
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Modal Body (Scrollable) ── */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Error Banner */}
          {saveError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-500/30 text-red-700 dark:text-red-300 text-xs">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{saveError}</div>
            </div>
          )}

          {/* ── Step 1: Japanese Sentence Input & Tokenize Button ── */}
          <div className="space-y-2 p-4 rounded-2xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Languages className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>1. Phát ngôn tiếng Nhật (Original Text)</span>
              </label>
              <span className="text-[11px] text-slate-400">
                Nhập cụm dài rồi nhấn nút bên dưới để bóc tách
              </span>
            </div>

            <textarea
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Nhập cụm tiếng Nhật đầy đủ..."
              className="w-full px-3.5 py-2.5 rounded-xl text-base font-sans font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Phạm vi thời gian Segment: <strong>{formatDisplayTime(segment.startTime)}</strong> đến{" "}
                <strong>{formatDisplayTime(segment.endTime)}</strong> (
                {(
                  timeSpanToSeconds(segment.endTime) - timeSpanToSeconds(segment.startTime)
                ).toFixed(2)}
                s)
              </span>

              <button
                type="button"
                onClick={handleTokenize}
                disabled={isTokenizing || !text.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-all shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isTokenizing ? "animate-spin" : ""}`} />
                <span>{isTokenizing ? "Đang phân rã..." : "Phân rã"}</span>
              </button>
            </div>
          </div>

          {/* ── Step 2: Kuromoji Tokens & Timestamps Validation ── */}
          <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5 text-blue-500" />
                <span>2. Kết quả Phân rã Token &amp; Kiểm tra Timestamp</span>
              </label>

              {items.length > 0 && (
                <button
                  type="button"
                  onClick={handleAutoDistribute}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-colors cursor-pointer"
                  title="Tự động chia đều thời gian cho các từ trong khoảng startTime - endTime"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Tự động chia đều Timestamp</span>
                </button>
              )}
            </div>

            {/* Validation Feedback Banner */}
            {validation && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${validation.isValid
                    ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
                    : "bg-amber-50 dark:bg-amber-950/30 border-amber-500/30 text-amber-800 dark:text-amber-300"
                  }`}
              >
                {validation.isValid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div className="font-bold">
                    {validation.isValid
                      ? "✓ Tất cả mốc Timestamp hợp lệ và nằm đúng trong phạm vi Segment!"
                      : `⚠️ Có ${validation.missingItemCount || validation.warnings.length} từ cần kiểm tra mốc Timestamp!`}
                  </div>
                  {validation.warnings.length > 0 && (
                    <ul className="list-disc pl-4 text-[11px] space-y-0.5">
                      {validation.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* Token / Items Chips Flow */}
            {items.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400">
                Chưa có dữ liệu từ tố. Hãy nhập câu tiếng Nhật và nhấn &quot;Phân rã&quot;.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-[11px] text-slate-400">
                  Danh sách từ tố (Tokens / AWS Transcribe Items):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {items.map((it, idx) => {
                    const surface = it.surface || it.text || "";
                    const isPunct =
                      it.type?.toLowerCase() === "punctuation" ||
                      surface === "。" ||
                      surface === "、" ||
                      surface === "？" ||
                      surface === "！" ||
                      surface === "." ||
                      surface === ",";
                    const isMissingTime = !it.startTime || !it.endTime;
                    const isLowConfidence = !isPunct && typeof it.confidence === "number" && it.confidence < 0.8;
                    const isVeryLowConfidence = !isPunct && typeof it.confidence === "number" && it.confidence < 0.7;

                    return (
                      <div
                        key={it.id || idx}
                        className={`p-2.5 rounded-xl border flex flex-col justify-between space-y-2 transition-all ${isMissingTime
                            ? "border-amber-400 bg-amber-50/50 dark:bg-amber-950/20"
                            : isLowConfidence
                              ? "border-red-400 bg-red-50/40 dark:bg-red-950/20"
                              : isPunct
                                ? "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0e1720]/40 opacity-80"
                                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28]"
                          }`}
                      >
                        {/* Item Header */}
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] text-slate-400">
                            #{it.sequence}
                          </span>
                          <div className="flex items-center gap-1">
                            {/* Confidence Badge */}
                            {isPunct ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500">
                                Dấu câu
                              </span>
                            ) : (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${isVeryLowConfidence
                                    ? "bg-red-600 text-white"
                                    : isLowConfidence
                                      ? "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30"
                                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                  }`}
                                title={
                                  isLowConfidence
                                    ? "AWS Transcribe nhận diện dưới 80% confidence"
                                    : "Độ tin cậy tốt"
                                }
                              >
                                {(it.confidence * 100).toFixed(0)}%
                              </span>
                            )}

                            {/* Missing Badge */}
                            {isMissingTime && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                Thiếu mốc giờ
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Word Surface & Reading */}
                        <div>
                          {it.reading && (
                            <div className="text-[10px] font-mono text-purple-600 dark:text-purple-400">
                              {it.reading}
                            </div>
                          )}
                          <div
                            className={`text-base font-bold ${isLowConfidence
                                ? "text-red-600 dark:text-red-400"
                                : "text-slate-900 dark:text-white"
                              }`}
                          >
                            {surface}
                          </div>
                        </div>

                        {/* Editable Timestamps */}
                        <div className="flex items-center gap-1.5 text-xs font-mono">
                          <input
                            type="text"
                            value={it.startTime || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setItems((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, startTime: val } : item
                                )
                              );
                            }}
                            placeholder="00:00:00.00"
                            className="w-1/2 px-2 py-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] text-slate-800 dark:text-slate-200"
                          />
                          <span className="text-slate-400">→</span>
                          <input
                            type="text"
                            value={it.endTime || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setItems((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, endTime: val } : item
                                )
                              );
                            }}
                            placeholder="00:00:00.00"
                            className="w-1/2 px-2 py-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] text-slate-800 dark:text-slate-200"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* ── Step 3: Subtitle Update (Chỉ hiện và bắt buộc khi Đang kiểm duyệt hoặc Sẵn sàng) ── */}
          {canShowVietnameseSubtitle && (
            <div className="space-y-2 p-4 rounded-2xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                  <span>3. Cập nhật Phụ đề Tiếng Việt (Subtitle)</span>
                  <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">
                  Nghĩa câu thay đổi cần cập nhật bản dịch tương ứng
                </span>
              </div>

              <input
                type="text"
                value={subtitleText}
                onChange={(e) => {
                  setSubtitleText(e.target.value);
                  if (saveError) setSaveError(null);
                }}
                placeholder="Nhập bản dịch tiếng Việt chuẩn xác cho câu này..."
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-medium bg-white dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                  isVietnameseEmpty
                    ? "border-red-500/80 dark:border-red-500/70 focus:ring-red-400"
                    : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]"
                }`}
              />
              {isVietnameseEmpty && (
                <p className="text-[11px] text-red-500 dark:text-red-400 flex items-center gap-1 font-medium">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>Vui lòng nhập bản dịch phụ đề tiếng Việt (không được để trống).</span>
                </p>
              )}
            </div>
          )}

          {/* ── Step 4: Learning Units (Flashcard Units) ── */}
          {videoStatus !== "processing" && (
            <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Layers className="w-3.5 h-3.5 text-purple-500" />
                <span>4. Đơn vị Học tập (Learning Units / Flashcards)</span>
              </label>
              <span className="text-[11px] text-slate-400">
                Tự động trích xuất từ câu &amp; cho phép curator bổ sung
              </span>
            </div>

            {/* Existing Learning Units */}
            <div className="flex flex-wrap gap-2.5">
              {learningUnits.map((lu) => (
                <div
                  key={lu.id}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-500/25 text-xs text-purple-900 dark:text-purple-200 shadow-2xs"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {lu.tokenSurface}{" "}
                      <span className="font-normal text-purple-600 dark:text-purple-400">
                        [{lu.reading}]
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lu.meaningVi} (
                      {typeof lu.jlptLevel === "string"
                        ? lu.jlptLevel
                        : lu.jlptLevel?.name || lu.jlptLevel?.code || "N5"}
                      )
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveLearningUnit(lu.id)}
                    className="p-1 rounded-md text-slate-400 hover:text-red-500 transition-colors"
                    title="Xóa đơn vị học tập"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Quick Add Learning Unit */}
            <div className="pt-2 flex items-center gap-2 flex-wrap">
              <input
                type="text"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Từ vựng (ví dụ: 文法)"
                className="w-28 px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={newReading}
                onChange={(e) => setNewReading(e.target.value)}
                placeholder="Cách đọc (ブンポウ)"
                className="w-28 px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
                placeholder="Nghĩa tiếng Việt (Ngữ pháp)"
                className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAddCustomLearningUnit}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-600 text-white hover:bg-purple-700 transition-colors cursor-pointer"
              >
                + Thêm thẻ
              </button>
            </div>
          </div>
          )}
        </div>

        {/* ── Modal Footer ── */}
        <div className="flex items-center justify-between p-4 px-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101720]">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {items.some((it) => !it.startTime || !it.endTime) ? (
              <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Vui lòng gán đầy đủ timestamp trước khi lưu!
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Sẵn sàng lưu cập nhật Segment
              </span>
            )}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || isVietnameseEmpty}
              title={isVietnameseEmpty ? "Vui lòng nhập bản dịch tiếng Việt" : undefined}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSaving ? "Đang lưu..." : "✓ Xác nhận & Lưu Segment"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
