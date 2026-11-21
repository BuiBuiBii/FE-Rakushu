"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Hand, RotateCcw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CharRangeValue {
  startCharIndex: number;
  endCharIndex: number;
}

export interface OovCharRangeSelectorProps {
  sentenceJp: string;
  value: CharRangeValue | null;
  onChange: (range: CharRangeValue | null) => void;
  maxLength?: number;
}

interface CharCell {
  char: string;
  start: number;
  end: number;
  idx: number;
}

export function OovCharRangeSelector({
  sentenceJp,
  value,
  onChange,
  maxLength = 100,
}: OovCharRangeSelectorProps) {
  const cells = useMemo<CharCell[]>(() => {
    const result: CharCell[] = [];
    let offset = 0;
    let idx = 0;
    for (const ch of sentenceJp) {
      const start = offset;
      const end = offset + ch.length;
      result.push({ char: ch, start, end, idx });
      offset = end;
      idx += 1;
    }
    return result;
  }, [sentenceJp]);

  const [isDragging, setIsDragging] = useState(false);
  const [tapAnchorIdx, setTapAnchorIdx] = useState<number | null>(null);
  const dragAnchorIdxRef = useRef<number | null>(null);
  const hasDraggedRef = useRef(false);

  // Reset internal anchors whenever sentenceJp changes or value is externally cleared
  useEffect(() => {
    setTapAnchorIdx(null);
    setIsDragging(false);
    dragAnchorIdxRef.current = null;
    hasDraggedRef.current = false;
  }, [sentenceJp]);

  useEffect(() => {
    if (!value) {
      setTapAnchorIdx(null);
    }
  }, [value]);

  const commitCellSpan = (idxA: number, idxB: number) => {
    if (cells.length === 0) return;
    const minIdx = Math.max(0, Math.min(idxA, idxB));
    const maxIdx = Math.min(cells.length - 1, Math.max(idxA, idxB));
    const startCharIndex = cells[minIdx].start;
    let endCharIndex = cells[maxIdx].end;

    if (endCharIndex - startCharIndex > maxLength) {
      // Clamp to the furthest cell within maxLength UTF-16 code units
      let clampedEnd = cells[minIdx].end;
      for (let i = minIdx; i <= maxIdx; i++) {
        if (cells[i].end - startCharIndex <= maxLength) {
          clampedEnd = cells[i].end;
        } else {
          break;
        }
      }
      endCharIndex = clampedEnd;
    }

    onChange({ startCharIndex, endCharIndex });
  };

  useEffect(() => {
    if (!isDragging) return;

    const finishDrag = () => {
      setIsDragging(false);
      if (hasDraggedRef.current) {
        setTapAnchorIdx(null);
      }
      dragAnchorIdxRef.current = null;
      hasDraggedRef.current = false;
    };

    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
    return () => {
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);
    };
  }, [isDragging]);

  const handleCellPointerDown = (
    idx: number,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    hasDraggedRef.current = false;

    // Support accessible click-start -> click-end selection when user taps 2 distinct chars
    if (tapAnchorIdx !== null && tapAnchorIdx !== idx) {
      commitCellSpan(tapAnchorIdx, idx);
      setTapAnchorIdx(null);
      dragAnchorIdxRef.current = idx;
      setIsDragging(true);
      return;
    }

    dragAnchorIdxRef.current = idx;
    setTapAnchorIdx(idx);
    setIsDragging(true);
    commitCellSpan(idx, idx);
  };

  const handleCellPointerEnter = (idx: number) => {
    if (!isDragging || dragAnchorIdxRef.current === null) return;
    if (idx !== dragAnchorIdxRef.current) {
      hasDraggedRef.current = true;
    }
    commitCellSpan(dragAnchorIdxRef.current, idx);
  };

  const handleContainerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragAnchorIdxRef.current === null) return;
    if (e.pointerType === "mouse") return; // mouse already fires pointerEnter smoothly
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cellEl = el?.closest<HTMLElement>("[data-oov-cell-idx]");
    if (!cellEl) return;
    const rawIdx = cellEl.getAttribute("data-oov-cell-idx");
    if (rawIdx == null) return;
    const idx = Number(rawIdx);
    if (!Number.isNaN(idx)) {
      if (idx !== dragAnchorIdxRef.current) {
        hasDraggedRef.current = true;
      }
      commitCellSpan(dragAnchorIdxRef.current, idx);
    }
  };

  const selectedText = useMemo(() => {
    if (!value) return "";
    if (
      value.startCharIndex < 0 ||
      value.endCharIndex <= value.startCharIndex ||
      value.endCharIndex > sentenceJp.length
    ) {
      return "";
    }
    return sentenceJp.slice(value.startCharIndex, value.endCharIndex);
  }, [sentenceJp, value]);

  const isWhitespaceOnly = Boolean(value && selectedText.trim().length === 0);

  const selectedCellIndices = useMemo(() => {
    if (!value) return { first: -1, last: -1 };
    let first = -1;
    let last = -1;
    for (const c of cells) {
      if (c.start >= value.startCharIndex && c.end <= value.endCharIndex) {
        if (first === -1) first = c.idx;
        last = c.idx;
      }
    }
    return { first, last };
  }, [cells, value]);

  if (!sentenceJp) {
    return (
      <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300">
        Không có câu tiếng Nhật để khoanh vùng từ mới (OOV).
      </div>
    );
  }

  return (
    <div className="p-3.5 rounded-xl bg-[#5B8267]/5 dark:bg-[#151f28] border border-[#5B8267]/30 dark:border-[#5B8267]/40 space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#476852] dark:text-[#84b291]">
          <Hand className="w-3.5 h-3.5 shrink-0" />
          <span>Kéo chọn khoảng ký tự của từ mới (OOV):</span>
        </div>

        {value && (
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setTapAnchorIdx(null);
            }}
            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Chọn lại</span>
          </button>
        )}
      </div>

      {/* Interactive Japanese Character Grid */}
      <div
        onPointerMove={handleContainerPointerMove}
        className="p-3 rounded-xl bg-white dark:bg-[#111820] border border-slate-200/90 dark:border-slate-700/80 flex flex-wrap items-center gap-y-1.5 touch-none select-none"
        role="group"
        aria-label="Chọn khoảng ký tự OOV trong câu tiếng Nhật"
      >
        {cells.map((cell) => {
          const isSelected =
            selectedCellIndices.first !== -1 &&
            cell.idx >= selectedCellIndices.first &&
            cell.idx <= selectedCellIndices.last;
          const isRangeStart = cell.idx === selectedCellIndices.first;
          const isRangeEnd = cell.idx === selectedCellIndices.last;
          const isSingle = isRangeStart && isRangeEnd;
          const isSpace = cell.char.trim().length === 0;

          return (
            <button
              key={`${cell.idx}-${cell.start}`}
              type="button"
              data-oov-cell-idx={cell.idx}
              onPointerDown={(e) => handleCellPointerDown(cell.idx, e)}
              onPointerEnter={() => handleCellPointerEnter(cell.idx)}
              className={cn(
                "font-japanese text-base sm:text-[17px] leading-snug px-1 py-1 min-w-[1.35rem] text-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B8267]",
                isSelected
                  ? cn(
                      "bg-[#5B8267] text-white font-bold shadow-2xs",
                      isSingle
                        ? "rounded-md"
                        : isRangeStart
                        ? "rounded-l-md rounded-r-none"
                        : isRangeEnd
                        ? "rounded-r-md rounded-l-none"
                        : "rounded-none"
                    )
                  : "text-slate-900 dark:text-slate-100 hover:bg-[#5B8267]/15 dark:hover:bg-[#5B8267]/25 rounded-md font-medium",
                isSpace && !isSelected && "text-slate-300 dark:text-slate-600"
              )}
              title={`Ký tự vị trí ${cell.start}`}
            >
              {isSpace ? "\u00A0" : cell.char}
            </button>
          );
        })}
      </div>

      {/* Live Preview & Char Index Readout */}
      {value && !isWhitespaceOnly ? (
        <div className="flex items-center justify-between gap-2 flex-wrap px-3 py-2 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 text-[11px]">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#84b291] shrink-0" />
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              Từ mới đã chọn:
            </span>
            <span className="font-japanese text-xs font-bold text-[#2D3436] dark:text-white px-2 py-0.5 rounded-md bg-white dark:bg-[#121920] border border-[#5B8267]/30 break-all">
              「{selectedText}」
            </span>
          </div>
          <span className="font-mono text-[10.5px] font-bold text-[#476852] dark:text-[#84b291] shrink-0">
            Index {value.startCharIndex}–{value.endCharIndex} ·{" "}
            {value.endCharIndex - value.startCharIndex} ký tự
          </span>
        </div>
      ) : isWhitespaceOnly ? (
        <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
          Khoảng bạn chọn chỉ chứa dấu cách. Vui lòng kéo chọn đúng ký tự của từ mới.
        </p>
      ) : (
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Mẹo: Giữ chuột và kéo ngang qua từ cần báo cáo, hoặc nhấp ký tự đầu rồi nhấp ký tự cuối.
        </p>
      )}
    </div>
  );
}
