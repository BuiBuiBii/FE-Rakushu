"use client";

import React from "react";
import Link from "next/link";
import { Play, Volume2, RotateCw } from "lucide-react";
import { FlashcardItem } from "@/types/srs";

interface FlashcardCardProps {
  card: FlashcardItem;
  isFlipped: boolean;
  onFlip: () => void;
}

export function FlashcardCard({
  card,
  isFlipped,
  onFlip,
}: FlashcardCardProps) {
  // Speech synthesis for native Japanese audio pronunciation
  const playAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(card.word);
      utterance.lang = "ja-JP";
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div
      onClick={onFlip}
      className="w-full bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 md:p-12 shadow-sm min-h-[380px] sm:min-h-[420px] flex flex-col justify-between cursor-pointer select-none transition-all duration-300 hover:shadow-md relative group"
    >
      {/* 1. Sub-header (Next review, Touch to flip hint, Review count) */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="px-3 py-1 rounded-full bg-slate-50 border border-slate-200/80 font-medium">
          Next review: {card.nextReview}
        </span>

        <span className="text-sky-600/90 hover:text-sky-700 font-semibold flex items-center gap-1">
          <RotateCw className="w-3 h-3 group-hover:rotate-180 transition-transform duration-500" />
          <span>Chạm để lật mặt sau</span>
        </span>

        <span className="px-3 py-1 rounded-full bg-slate-50 border border-slate-200/80 font-medium">
          Lần ôn #{card.reviewCount}
        </span>
      </div>

      {/* 2. Main Center Content */}
      <div className="my-auto py-8 text-center flex flex-col items-center justify-center space-y-2">
        {/* Furigana Reading */}
        <p className="text-sm md:text-base font-bold text-sky-600 tracking-wide">
          【{card.reading}】
        </p>

        {/* Kanji / Word Heading */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#2d3436] tracking-wide my-2">
          {card.word}
        </h1>

        {/* Dynamic Back or Front Content */}
        {!isFlipped ? (
          <p className="text-xs sm:text-sm text-slate-400 font-normal">
            (Nhấp vào đây để xem định nghĩa tiếng Việt & câu gốc)
          </p>
        ) : (
          <div className="pt-2 space-y-2 max-w-lg mx-auto animate-fadeIn">
            {/* Meaning */}
            <p className="text-base sm:text-lg font-bold text-emerald-700">
              {card.meaning}
            </p>

            {/* Part of Speech */}
            {card.partOfSpeech && (
              <span className="inline-block px-3 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                {card.partOfSpeech}
              </span>
            )}

            {/* Example sentence from video */}
            {card.exampleSentence && (
              <div className="pt-2 text-xs sm:text-sm text-slate-600 bg-slate-50/80 p-3 rounded-2xl border border-slate-100">
                <p className="font-semibold text-slate-800">
                  {card.exampleSentence}
                </p>
                {card.exampleSentenceVi && (
                  <p className="text-slate-500 mt-0.5 italic">
                    {card.exampleSentenceVi}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Bottom Row: Replay Context & Audio Speaker */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-100/80">
        {/* Replay Context Button */}
        <Link
          href={`/watch/${card.videoId || "demo"}?t=${card.timestamp}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold transition-colors shadow-2xs"
          title="Nhảy đến phân cảnh video gốc"
        >
          <Play className="w-3.5 h-3.5 fill-sky-700" />
          <span>Replay Context ({card.timestamp})</span>
        </Link>

        {/* Audio Speaker Pronunciation */}
        <button
          onClick={playAudio}
          aria-label="Phát âm từ vựng"
          className="p-2.5 rounded-full text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition-colors"
          title="Nghe phát âm"
        >
          <Volume2 className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

