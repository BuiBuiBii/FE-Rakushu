"use client";

import React from "react";
import { WordToken, SubtitleItem } from "@/types/watch";
import { cn } from "@/lib/utils";

interface SubtitleDisplayProps {
  currentSubtitle: SubtitleItem;
  isCinematic: boolean;
  selectedTokenId?: string;
  onSelectToken?: (token: WordToken) => void;
}

export function SubtitleDisplay({
  currentSubtitle,
  isCinematic,
  selectedTokenId,
  onSelectToken,
}: SubtitleDisplayProps) {
  return (
    <div className="flex-1 flex flex-col items-center mt-2.5 gap-2 w-full max-w-4xl mx-auto px-2 pb-2 select-none">
      {/* Active Subtitle Furigana Pill (Clean Dark Glass, No Popover) */}
      <div
        className={cn(
          "rounded-2xl px-6 py-3.5 inline-flex items-end gap-4 sm:gap-6 shadow-[0_8px_30px_rgba(0,0,0,0.3)] transition-all duration-300 flex-wrap justify-center",
          "bg-slate-900/85 backdrop-blur-xl border border-slate-700/60",
          isCinematic ? "shadow-2xl border-slate-600/70" : ""
        )}
      >
        {currentSubtitle.tokens.map((token, index) => {
          const isSelected = selectedTokenId
            ? token.id === selectedTokenId
            : index === 0;
          const isLearningUnit = !!token.collection || !!token.meaning;

          return (
            <button
              type="button"
              key={token.id}
              onClick={() => onSelectToken?.(token)}
              className="inline-flex flex-col items-center group cursor-pointer focus:outline-none transition-transform active:scale-95 relative"
              title={
                token.meaning
                  ? `[${token.collection || "Từ vựng"}] ${token.kanji}: ${token.meaning}`
                  : `Nhấp để tra cứu "${token.kanji}"`
              }
            >
              {/* Furigana Reading or Type badge */}
              <span
                className={cn(
                  "h-4 flex items-center justify-center font-japanese text-[10px] font-medium tracking-tight mb-0.5 transition-colors select-none",
                  isSelected
                    ? "text-[#c7dccd] font-semibold"
                    : isLearningUnit
                      ? "text-emerald-300 group-hover:text-emerald-200 font-semibold"
                      : "text-slate-300 group-hover:text-[#c7dccd]"
                )}
              >
                {token.furigana || (isLearningUnit && token.type ? token.type : "\u00A0")}
              </span>

              {/* Kanji / Japanese Word Text */}
              <span
                className={cn(
                  "font-japanese text-xl sm:text-2xl font-bold tracking-wide transition-all pb-1 border-b-2",
                  isSelected
                    ? "text-white border-[#5B8267]"
                    : isLearningUnit
                      ? "text-white border-b-2 border-dashed border-emerald-400 hover:border-emerald-300"
                      : "text-white/95 border-transparent hover:border-[#5B8267]/50 group-hover:text-white"
                )}
              >
                {token.kanji}
              </span>
            </button>
          );
        })}
      </div>

      {/* Vietnamese Translation Text */}
      <p
        className={cn(
          "text-sm sm:text-base font-medium transition-colors duration-300 text-center max-w-2xl px-4 mt-1 leading-snug",
          isCinematic ? "text-slate-200" : "text-slate-700"
        )}
      >
        {currentSubtitle.vietnamese}
      </p>
    </div>
  );
}
