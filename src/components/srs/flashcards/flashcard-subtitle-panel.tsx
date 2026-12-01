"use client";

import React from "react";
import { ImmersionSentenceToken } from "@/types/srs";

interface FlashcardSubtitlePanelProps {
  tokens: ImmersionSentenceToken[];
  sentenceVi?: string;
  viCandidates: string[];
}

const KANJI_REGEX = /[\u3400-\u4dbf\u4e00-\u9faf\u3005]/;

function renderVietnameseWithSubtleHighlight(
  fullText: string,
  searchPhrases: string[]
): React.ReactNode {
  if (!fullText) return fullText;

  const validPhrases = searchPhrases
    .map((p) => p.trim())
    .filter((p) => p.length >= 3)
    .sort((a, b) => b.length - a.length);

  if (validPhrases.length === 0) return fullText;

  const escaped = validPhrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(?<![\\p{L}\\p{N}])(${escaped.join("|")})(?![\\p{L}\\p{N}])`, "giu");
  const parts = fullText.split(regex);
  if (parts.length <= 1) return fullText;

  return parts.map((part, idx) => {
    const isMatch = validPhrases.some(
      (phrase) => phrase.toLowerCase() === part.toLowerCase()
    );
    if (isMatch) {
      return (
        <span
          key={idx}
          className="font-semibold text-[#395342] dark:text-[#b5dec0] underline decoration-[#5B8267]/60 decoration-2 underline-offset-4"
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

export const FlashcardSubtitlePanel: React.FC<FlashcardSubtitlePanelProps> = ({
  tokens,
  sentenceVi,
  viCandidates,
}) => {
  if (tokens.length === 0 && !sentenceVi) {
    return null;
  }

  return (
    <div className="w-full flex flex-col items-center gap-2 text-center">
      {/* Watch / Curator Canonical Dark Frosted Furigana Pill */}
      {tokens.length > 0 && (
        <div className="w-fit max-w-full rounded-2xl px-5 py-2.5 sm:px-6 sm:py-3 text-center shadow-[0_8px_24px_rgba(0,0,0,0.22)] bg-slate-900/90 dark:bg-slate-950/95 backdrop-blur-xl border border-slate-700/70 mx-auto">
          <div className="font-japanese text-lg sm:text-xl font-bold tracking-normal inline-block text-center leading-[2.35] select-text">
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
                    className="inline-block font-japanese text-[#c7dccd] border-b-2 border-dashed border-[#7da78c] bg-[#5B8267]/30 px-1.5 py-0.5 rounded-md mx-0.5 align-baseline"
                  >
                    {showRuby ? (
                      <ruby className="font-japanese">
                        {surface}
                        <rt className="text-[10px] sm:text-[11px] font-semibold font-japanese text-[#c7dccd] select-none leading-none pb-0.5">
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
                  className="font-japanese text-white/95 align-baseline"
                >
                  {showRuby ? (
                    <ruby className="font-japanese">
                      {surface}
                      <rt className="text-[10px] font-normal font-japanese text-slate-300 select-none leading-none pb-0.5">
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

      {/* Clean Vietnamese Translation Directly Beneath Pill (Matches Watch SubtitleDisplay) */}
      {sentenceVi && (
        <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 text-center max-w-2xl px-2 leading-relaxed">
          {renderVietnameseWithSubtleHighlight(sentenceVi, viCandidates)}
        </p>
      )}
    </div>
  );
};
