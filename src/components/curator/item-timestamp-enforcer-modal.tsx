"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  RefreshCw,
  SlidersHorizontal,
  Play,
  ShieldAlert,
} from "lucide-react";
import {
  TranscriptLineDetail,
  TranscriptItem,
  TimestampValidationResult,
} from "@/types/curator-transcript";
import {
  formatDisplayTime,
  redistributeTimestampsEvenly,
  validateSegmentTimestamps,
  timeSpanToSeconds,
  secondsToTimeSpan,
} from "@/services/kuromoji-service";

interface ItemTimestampEnforcerModalProps {
  segment: TranscriptLineDetail;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedItems: TranscriptItem[]) => Promise<void>;
  onJumpToTime?: (sec: number) => void;
  currentVideoTimeSec?: number;
}

export function ItemTimestampEnforcerModal({
  segment,
  isOpen,
  onClose,
  onSave,
  onJumpToTime,
  currentVideoTimeSec = 0,
}: ItemTimestampEnforcerModalProps) {
  const [hasMounted, setHasMounted] = useState<boolean>(false);
  useEffect(() => {
    setHasMounted(true);
  }, []);

  const [items, setItems] = useState<TranscriptItem[]>(segment.transcriptItems || []);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const validation: TimestampValidationResult = validateSegmentTimestamps(
    items,
    segment.startTime,
    segment.endTime
  );

  const missingItems = items.filter((it) => !it.startTime || !it.endTime);

  // ── Auto Distribute Evenly ──────────────────────────────────────────────────
  const handleAutoDistribute = () => {
    const updated = redistributeTimestampsEvenly(items, segment.startTime, segment.endTime);
    setItems(updated);
    setErrorMsg(null);
  };

  // ── Set Current Video Time as startTime for item ───────────────────────────
  const handleSetCurrentVideoTime = (index: number) => {
    const timeStr = secondsToTimeSpan(currentVideoTimeSec);
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      startTime: timeStr,
      endTime: secondsToTimeSpan(currentVideoTimeSec + 0.3),
    };
    setItems(updated);
  };

  // ── Save Handler (Strict Enforcement) ───────────────────────────────────────
  const handleSave = async () => {
    if (missingItems.length > 0) {
      setErrorMsg(
        `BẮT BUỘC: Còn ${missingItems.length} từ chưa có mốc timestamp! Bạn phải nhập timestamp hoặc bấm "Tự động phân bổ đều" cho từng từ trước khi lưu.`
      );
      return;
    }

    try {
      setIsSaving(true);
      setErrorMsg(null);
      await onSave(items);
      onClose();
    } catch (err) {
      console.error("Lỗi khi lưu timestamp item:", err);
      setErrorMsg("Không thể lưu thay đổi timestamp.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen || !hasMounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kiểm tra & Gán Timestamp cho từng Từ"
      className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 overflow-hidden"
    >
      {/* Full screen backdrop: tràn viền 100% viewport */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity duration-150 animate-in fade-in"
      />

      <div
        className="relative z-10 w-full max-w-3xl max-h-[90vh] flex flex-col bg-white dark:bg-[#151f28] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal Header ── */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101720]">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  Ép kiểm tra Timestamp
                </span>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Segment #{segment.sequence} ({formatDisplayTime(segment.startTime)} -{" "}
                  {formatDisplayTime(segment.endTime)})
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                Kiểm tra &amp; Gán Timestamp cho từng Từ (AWS Transcribe Items)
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

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Status Alert Banner */}
          {missingItems.length > 0 ? (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  Phát hiện {missingItems.length} từ chưa có mốc timestamp hợp lệ!
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                Theo quy chuẩn chất lượng học liệu Rakushu, mỗi từ tố trong câu đều phải có mốc thời
                gian chính xác để hỗ trợ tính năng tra cứu từ vựng và shadow playback theo từng từ. Vui
                lòng gán mốc giờ cho các từ được đánh dấu đỏ/cam bên dưới.
              </p>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="font-semibold">
                ✓ 100% từ đã có mốc timestamp đầy đủ ({items.length}/{items.length} items)!
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-500/30 text-red-700 dark:text-red-300 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Quick Actions Bar */}
          <div className="flex items-center justify-between flex-wrap gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Công cụ hỗ trợ định thời gian nhanh:
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAutoDistribute}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors shadow-2xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>⚡ Tự động phân bổ đều trong Segment</span>
              </button>
            </div>
          </div>

          {/* Item List Table */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Danh sách từng từ tố ({items.length} items)
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => {
                const surface = item.surface || item.text || "";
                const isPunct =
                  item.type?.toLowerCase() === "punctuation" ||
                  surface === "。" ||
                  surface === "、" ||
                  surface === "？" ||
                  surface === "！" ||
                  surface === "." ||
                  surface === ",";
                const isMissing = !item.startTime || !item.endTime;
                const isLowConfidence = !isPunct && typeof item.confidence === "number" && item.confidence < 0.8;

                return (
                  <div
                    key={item.id || idx}
                    className={`p-3 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isMissing
                        ? "border-amber-400 dark:border-amber-500/80 bg-amber-50/50 dark:bg-amber-950/20 ring-2 ring-amber-400/20"
                        : isLowConfidence
                        ? "border-red-300 dark:border-red-900/60 bg-red-50/20 dark:bg-red-950/10"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28]"
                    }`}
                  >
                    {/* Left: Sequence, Surface, Reading, Confidence */}
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        #{item.sequence}
                      </span>

                      <div>
                        {item.reading && (
                          <div className="text-[10px] font-mono text-purple-600 dark:text-purple-400">
                            {item.reading}
                          </div>
                        )}
                        <div className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{surface}</span>
                          {isPunct ? (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500">
                              Dấu câu
                            </span>
                          ) : (
                            <span
                              className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                item.confidence < 0.7
                                  ? "bg-red-600 text-white"
                                  : item.confidence < 0.8
                                  ? "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30"
                                  : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              }`}
                            >
                              {(item.confidence * 100).toFixed(0)}%
                            </span>
                          )}
                        </div>
                      </div>

                      {isMissing && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0">
                          ⚠️ Chưa có timestamp
                        </span>
                      )}
                    </div>

                    {/* Right: Timestamp Inputs & Quick Buttons */}
                    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                      <div className="flex items-center gap-1 text-xs font-mono">
                        <input
                          type="text"
                          value={item.startTime || ""}
                          placeholder="Chưa có"
                          onChange={(e) => {
                            const val = e.target.value;
                            setItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, startTime: val } : it))
                            );
                          }}
                          className={`w-28 px-2.5 py-1.5 rounded-xl border text-xs ${
                            !item.startTime
                              ? "border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold"
                              : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                          }`}
                        />
                        <span className="text-slate-400">→</span>
                        <input
                          type="text"
                          value={item.endTime || ""}
                          placeholder="Chưa có"
                          onChange={(e) => {
                            const val = e.target.value;
                            setItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, endTime: val } : it))
                            );
                          }}
                          className={`w-28 px-2.5 py-1.5 rounded-xl border text-xs ${
                            !item.endTime
                              ? "border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold"
                              : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                          }`}
                        />
                      </div>

                      {/* Play or Set buttons */}
                      {onJumpToTime && item.startTime && (
                        <button
                          type="button"
                          onClick={() => onJumpToTime(timeSpanToSeconds(item.startTime))}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Nghe từ mốc này"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleSetCurrentVideoTime(idx)}
                        className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                        title="Lấy mốc thời gian video hiện tại"
                      >
                        ⏱️ Lấy mốc video
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between p-4 px-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101720]">
          <div className="text-xs">
            {missingItems.length > 0 ? (
              <span className="text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Còn {missingItems.length} từ chưa có mốc thời gian</span>
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Đã kiểm tra đầy đủ mốc thời gian</span>
              </span>
            )}
          </div>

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
              disabled={isSaving || missingItems.length > 0}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                missingItems.length > 0
                  ? "bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed opacity-60"
                  : "bg-[#5B8267] text-white hover:bg-[#4a6b54] cursor-pointer"
              }`}
            >
              {isSaving
                ? "Đang lưu..."
                : missingItems.length > 0
                ? "Chưa đủ timestamp"
                : "✓ Xác nhận Timestamp"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
