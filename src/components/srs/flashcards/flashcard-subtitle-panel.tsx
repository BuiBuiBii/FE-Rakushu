"use client";

import React from "react";
import { ImmersionSentenceToken } from "@/types/srs";

interface FlashcardSubtitlePanelProps {
  tokens: ImmersionSentenceToken[];
  sentenceVi?: string;
  viCandidates: string[];
}

const KANJI_REGEX = /[\u3400-\u4dbf\u4e00-\u9faf\u3005]/;

export const FlashcardSubtitlePanel: React.FC<FlashcardSubtitlePanelProps> = ({
  tokens,
  sentenceVi,
}) => {
  if (tokens.length === 0 && !sentenceVi) {
    return null;
  }

  return (
    <div className="w-full flex flex-col items-center gap-2 text-center">
      {/* Light/Dark Theme Consistent Subtitle Container */}
      {tokens.length > 0 && (
        <div className="w-fit max-w-full rounded-2xl px-5 py-2.5 sm:px-6 sm:py-3 text-center bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs mx-auto">
          <div className="font-japanese text-lg sm:text-xl font-bold tracking-normal text-slate-800 dark:text-slate-100 inline-block text-center leading-[2.35] select-text">
            {tokens.map((token, idx) => {
              const surface = token.kanji || token.text || "";
              const showRuby =
                Boolean(token.ruby) &&
                token.ruby !== surface &&
                KANJI_REGEX.test(surface);

              if (token.isTargetWord) {
                return (
                  <span
                    key={idx}
                    className="inline-block font-japanese text-[#395342] dark:text-[#c7dccd] border-b-2 border-dashed border-[#5B8267] dark:border-[#7da78c] bg-[#5B8267]/12 dark:bg-[#5B8267]/30 px-1.5 py-0.5 rounded-md mx-0.5 align-baseline"
                  >
                    {showRuby ? (
                      <ruby className="font-japanese">
                        {surface}
                        <rt className="text-[10px] sm:text-[11px] font-semibold font-japanese text-[#5B8267] dark:text-[#c7dccd] select-none leading-none pb-0.5">
                          {token.ruby}
                        </rt>
                      </ruby>
                    ) : (
                      surface
                    )}
                  </span>
                );
              }

              return (
                <span
                  key={idx}
                  className="font-japanese text-slate-800 dark:text-slate-100 align-baseline"
                >
                  {showRuby ? (
                    <ruby className="font-japanese">
                      {surface}
                      <rt className="text-[10px] font-normal font-japanese text-slate-500 dark:text-slate-400 select-none leading-none pb-0.5">
                        {token.ruby}
                      </rt>
                    </ruby>
                  ) : (
                    surface
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Clean Vietnamese Translation Directly Beneath Pill */}
      {sentenceVi && (
        <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 text-center max-w-2xl px-2 leading-relaxed">
          {sentenceVi}
        </p>
      )}
    </div>
  );
};
