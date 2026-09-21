"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { FlashcardTopbar } from "@/components/srs/flashcards/flashcard-topbar";
import { FlashcardDeckSidebar } from "@/components/srs/flashcards/flashcard-deck-sidebar";
import { ImmersionVideoStudio } from "@/components/srs/flashcards/immersion-video-studio";
import { FlashcardKeyboardShortcuts } from "@/components/srs/flashcards/flashcard-keyboard-shortcuts";
import { MOCK_IMMERSION_FLASHCARDS } from "@/services/srs-data";
import { ImmersionFlashcard, SM2Grade } from "@/types/srs";

export default function SrsFlashcardsPage() {
  const [deck, setDeck] = useState<ImmersionFlashcard[]>(MOCK_IMMERSION_FLASHCARDS);
  const [selectedCardId, setSelectedCardId] = useState<string>(
    MOCK_IMMERSION_FLASHCARDS[0]?.id || ""
  );
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
  const [shortcutsEnabled, setShortcutsEnabled] = useState<boolean>(true);

  // Filter cards by search query
  const filteredCards = useMemo(() => {
    if (!searchQuery.trim()) return deck;
    const q = searchQuery.toLowerCase();
    return deck.filter(
      (c) =>
        c.romaji.toLowerCase().includes(q) ||
        c.word.toLowerCase().includes(q) ||
        c.reading.toLowerCase().includes(q) ||
        c.meaning.toLowerCase().includes(q)
    );
  }, [deck, searchQuery]);

  // Current active card
  const currentIndex = useMemo(() => {
    const idx = deck.findIndex((c) => c.id === selectedCardId);
    return idx !== -1 ? idx : 0;
  }, [deck, selectedCardId]);

  const currentCard = useMemo(() => {
    return deck[currentIndex] || deck[0];
  }, [deck, currentIndex]);

  const completedCount = useMemo(() => {
    return deck.filter((c) => c.status === "completed").length;
  }, [deck]);

  // Select card
  const handleSelectCard = (card: ImmersionFlashcard) => {
    setSelectedCardId(card.id);
  };

  // Next / Previous
  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      setSelectedCardId(deck[currentIndex - 1].id);
    }
  }, [currentIndex, deck]);

  const handleNext = useCallback(() => {
    if (currentIndex < deck.length - 1) {
      setSelectedCardId(deck[currentIndex + 1].id);
    }
  }, [currentIndex, deck]);

  // Rate with SM-2
  const handleRate = useCallback(
    (grade: SM2Grade) => {
      // Mark card as completed in deck
      setDeck((prev) =>
        prev.map((item, idx) => {
          if (idx === currentIndex) {
            return {
              ...item,
              status: "completed",
              statusLabel: "HOÀN THÀNH",
            };
          }
          return item;
        })
      );

      // Auto advance to next card if enabled
      if (currentIndex < deck.length - 1) {
        setSelectedCardId(deck[currentIndex + 1].id);
      }
    },
    [currentIndex, deck.length]
  );

  // Global Keyboard Shortcuts
  useEffect(() => {
    if (!shortcutsEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        handleRate("easy");
      } else if (e.key === "1") {
        e.preventDefault();
        handleRate("again");
      } else if (e.key === "2") {
        e.preventDefault();
        handleRate("good");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrevious();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shortcutsEnabled, handleRate, handlePrevious, handleNext]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-100/70 dark:bg-slate-950 font-sans">
      {/* 1. Topbar */}
      <FlashcardTopbar
        deckTitle="Jujutsu Kaisen S01E02"
        totalCards={deck.length}
        completedCards={completedCount}
        streakDays={14}
      />

      {/* 2. Main 2-Column Content Studio */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col lg:flex-row gap-5 items-stretch">
        {/* Left Column: Cards Sidebar */}
        <FlashcardDeckSidebar
          cards={filteredCards}
          selectedCardId={currentCard.id}
          onSelectCard={handleSelectCard}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          autoPlayNext={autoPlayNext}
          onToggleAutoPlay={() => setAutoPlayNext((prev) => !prev)}
          shortcutsEnabled={shortcutsEnabled}
          onToggleShortcuts={() => setShortcutsEnabled((prev) => !prev)}
          completedCount={completedCount}
        />

        {/* Right Column: Immersion Studio */}
        <ImmersionVideoStudio
          card={currentCard}
          currentIndex={currentIndex}
          totalCards={deck.length}
          completedCount={completedCount}
          onPrevious={handlePrevious}
          onNext={handleNext}
          onRate={handleRate}
        />
      </main>

      {/* 3. Sticky Bottom Shortcuts Bar */}
      <FlashcardKeyboardShortcuts />
    </div>
  );
}
