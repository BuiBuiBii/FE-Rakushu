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
      {/* Active Subtitle Furigana Pill (Nối liền các chữ thành câu tiếng Nhật tự nhiên, không bị rời rạc) */}
      <div
        className={cn(
          "rounded-2xl px-6 py-3.5 text-center shadow-[0_8px_30px_rgba(0,0,0,0.3)] transition-all duration-300",
          "bg-slate-900/85 backdrop-blur-xl border border-slate-700/60 max-w-3xl",
          isCinematic ? "shadow-2xl border-slate-600/70" : ""
        )}
      >
        <div className="font-japanese text-xl sm:text-2xl font-bold tracking-normal inline-block text-center leading-[2.6]">
          {currentSubtitle.tokens.map((token) => {
            const isSelected = selectedTokenId ? token.id === selectedTokenId : false;
            const isLearningUnit = !!token.collection || !!token.meaning;
            const hasKanji = /[\u4e00-\u9faf]/.test(token.kanji);
            const hasRuby = hasKanji && !!token.furigana && token.furigana !== token.kanji;

            if (isLearningUnit) {
              return (
                <button
                  type="button"
                  key={token.id}
                  onClick={() => onSelectToken?.(token)}
                  className={cn(
                    "inline-block font-japanese cursor-pointer focus:outline-none transition-colors align-baseline mx-0 px-0.5",
                    "border-b-2 border-dashed",
                    isSelected
                      ? "text-white border-[#5B8267] bg-[#5B8267]/25 rounded-xs"
                      : "text-white border-emerald-400 hover:border-emerald-300 hover:bg-emerald-500/15 rounded-xs"
                  )}
                  title={
                    token.meaning
                      ? `[${token.collection || "Từ vựng"}] ${token.kanji}: ${token.meaning}`
                      : `Nhấp để tra cứu "${token.kanji}"`
                  }
                >
                  {hasRuby ? (
                    <ruby className="font-japanese">
                      {token.kanji}
                      <rt
                        className={cn(
                          "text-[10px] sm:text-[11px] font-medium font-japanese select-none leading-none pb-0.5",
                          isSelected
                            ? "text-[#c7dccd] font-semibold"
                            : "text-emerald-300 font-semibold"
                        )}
                      >
                        {token.furigana}
                      </rt>
                    </ruby>
                  ) : (
                    token.kanji
                  )}
                </button>
              );
            }

            // Từ / trợ từ thông thường: Nối liền mạch với từ kế tiếp, không khoảng cách
            return (
              <span
                key={token.id}
                className="font-japanese text-white/95 align-baseline"
              >
                {token.kanji}
              </span>
            );
          })}
        </div>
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
