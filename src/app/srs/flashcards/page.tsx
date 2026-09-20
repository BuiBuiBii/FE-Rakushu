"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BrainCircuit } from "lucide-react";
import { FlashcardProgress } from "@/components/srs/flashcard-progress";
import { FlashcardCard } from "@/components/srs/flashcard-card";
import { Sm2RatingBar } from "@/components/srs/sm2-rating-bar";
import { SrsCompleted } from "@/components/srs/srs-completed";
import {
  MOCK_FLASHCARDS_DECK,
  SM2_RATING_OPTIONS,
} from "@/services/srs-data";
import { SM2Grade } from "@/types/srs";

export default function SrsFlashcardsPage() {
  const [deck, setDeck] = useState(MOCK_FLASHCARDS_DECK);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [reviewedCount, setReviewedCount] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const currentCard = deck[currentIndex];

  const handleRate = (grade: SM2Grade) => {
    setReviewedCount((prev) => prev + 1);

    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((prev) => prev + 1);
      setIsFlipped(false);
    } else {
      setIsCompleted(true);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setReviewedCount(0);
    setIsFlipped(false);
    setIsCompleted(false);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-6 space-y-5">
      {/* Top Navigation Links */}
      <div className="flex items-center justify-between px-1">
        <Link
          href="/video_library"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Thoát về Kho Video</span>
        </Link>

        <Link
          href="/srs/quiz"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10 hover:bg-[#5B8267]/20 transition-colors"
        >
          <BrainCircuit className="w-3.5 h-3.5" />
          <span>Luyện Trắc nghiệm Smart SRS (SM-2) →</span>
        </Link>
      </div>

      {/* 1. Top Progress Bar */}
      <FlashcardProgress
        currentIndex={currentIndex}
        totalCards={deck.length}
        reviewedCount={reviewedCount}
      />

      {/* 2. Main Flashcard Section */}
      {!isCompleted ? (
        <>
          <FlashcardCard
            card={currentCard}
            isFlipped={isFlipped}
            onFlip={() => setIsFlipped((prev) => !prev)}
          />

          {/* 3. Bottom SM-2 Rating Controls */}
          <Sm2RatingBar options={SM2_RATING_OPTIONS} onRate={handleRate} />
        </>
      ) : (
        <SrsCompleted
          totalReviewed={deck.length}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}
