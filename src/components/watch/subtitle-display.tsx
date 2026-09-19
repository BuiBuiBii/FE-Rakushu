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
    <div className="flex-1 flex flex-col items-center mt-3 gap-2.5 w-full max-w-4xl mx-auto overflow-y-auto px-2 pb-3 select-none">
      {/* Active Subtitle Furigana Card */}
      <div
        className={cn(
          "rounded-2xl px-6 py-3.5 inline-flex items-end gap-5 sm:gap-6 shadow-md transition-all duration-300 flex-wrap justify-center",
          isCinematic
            ? "bg-slate-900/95 border border-slate-700 shadow-2xl"
            : "bg-slate-700/90 text-white border border-slate-600/50"
        )}
      >
        {currentSubtitle.tokens.map((token, index) => {
          const isSelected = selectedTokenId
            ? token.id === selectedTokenId
            : index === 0;

          return (
            <div
              key={token.id}
              onClick={() => onSelectToken?.(token)}
              className={cn(
                "flex flex-col items-center pb-1 cursor-pointer transition-all duration-150 hover:opacity-80 active:scale-95 group",
                isSelected
                  ? "border-b-2 border-emerald-400"
                  : "border-b-2 border-transparent hover:border-slate-400/50"
              )}
              title={token.meaning ? `${token.meaning} (Nhấp để xem giải thích & ghi chú)` : "Nhấp để xem giải thích & ghi chú"}
            >
              {/* Furigana reading */}
              <span
                className={cn(
                  "text-[11px] font-medium mb-0.5 tracking-tight transition-colors",
                  isSelected
                    ? "text-emerald-300 group-hover:text-emerald-200"
                    : "text-slate-300 group-hover:text-white"
                )}
              >
                {token.furigana || " "}
              </span>

              {/* Kanji / Japanese Word */}
              <span className="text-lg sm:text-xl font-bold text-white tracking-wide">
                {token.kanji}
              </span>
            </div>
          );
        })}
      </div>

      {/* Vietnamese Translation Text */}
      <p
        className={cn(
          "text-base sm:text-lg font-bold transition-colors duration-300 text-center max-w-2xl px-4 mt-0.5",
          isCinematic ? "text-white" : "text-slate-900"
        )}
      >
        {currentSubtitle.vietnamese}
      </p>
    </div>
  );
}
