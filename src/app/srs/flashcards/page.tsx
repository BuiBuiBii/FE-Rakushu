"use client";

import React, { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, BrainCircuit } from "lucide-react";
import { FlashcardDeckSidebar } from "@/components/srs/flashcards/flashcard-deck-sidebar";
import { ImmersionVideoStudio } from "@/components/srs/flashcards/immersion-video-studio";

import { MOCK_IMMERSION_FLASHCARDS, getImmersionFlashcardsForWordIds } from "@/services/srs-data";
import { ImmersionFlashcard, SM2Grade } from "@/types/srs";

function SrsFlashcardsContent() {
  const searchParams = useSearchParams();
  const wordsParam = searchParams.get("words");
  const statusParam = searchParams.get("status");
  const titleParam = searchParams.get("title");

  // Filter initial deck with 100% exact card matching for the requested words
  const initialDeck = useMemo(() => {
    if (!wordsParam) return MOCK_IMMERSION_FLASHCARDS;
    const selectedIds = wordsParam.split(",").map((s) => s.trim());
    return getImmersionFlashcardsForWordIds(selectedIds);
  }, [wordsParam]);

  const [deck, setDeck] = useState<ImmersionFlashcard[]>(initialDeck);
  const [selectedCardId, setSelectedCardId] = useState<string>(
    initialDeck[0]?.id || MOCK_IMMERSION_FLASHCARDS[0]?.id || ""
  );

  // Sync state whenever URL wordsParam changes
  useEffect(() => {
    setDeck(initialDeck);
    if (initialDeck.length > 0) {
      setSelectedCardId(initialDeck[0].id);
    }
  }, [initialDeck]);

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
      const ratedCard = deck[currentIndex];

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

      // Lưu trữ tiến độ ôn tập vào localStorage và sessionStorage để trang /srs nhận diện từ đã được ôn
      if (ratedCard?.id && typeof window !== "undefined") {
        try {
          const todayStr = new Date().toISOString().slice(0, 10);
          const dailyKey = `srs_daily_stats_${todayStr}`;
          const rawDaily = localStorage.getItem(dailyKey);
          const parsed = rawDaily ? JSON.parse(rawDaily) : {};
          const prevReviewed: string[] = Array.isArray(parsed?.reviewedCardIds) ? parsed.reviewedCardIds : [];
          if (!prevReviewed.includes(ratedCard.id)) {
            const nextReviewed = [...prevReviewed, ratedCard.id];
            localStorage.setItem(
              dailyKey,
              JSON.stringify({
                ...parsed,
                date: todayStr,
                reviewed: (parsed.reviewed || 0) + 1,
                reviewedCardIds: nextReviewed,
                correctCardIds: Array.from(new Set([...(parsed.correctCardIds || []), ratedCard.id])),
                timestamp: Date.now(),
              })
            );
          }

          // Cập nhật session storage
          const rawSession = sessionStorage.getItem("srs_last_quiz_completed");
          const parsedSession = rawSession ? JSON.parse(rawSession) : {};
          const sessionReviewed: string[] = Array.isArray(parsedSession?.reviewedCardIds)
            ? parsedSession.reviewedCardIds
            : [];
          if (!sessionReviewed.includes(ratedCard.id)) {
            sessionStorage.setItem(
              "srs_last_quiz_completed",
              JSON.stringify({
                ...parsedSession,
                reviewed: (parsedSession.reviewed || 0) + 1,
                reviewedCardIds: [...sessionReviewed, ratedCard.id],
                reviewedIds: [...sessionReviewed, ratedCard.id],
                correctCardIds: Array.from(new Set([...(parsedSession.correctCardIds || []), ratedCard.id])),
                timestamp: Date.now(),
              })
            );
          }
        } catch (err) {
          console.error("Lỗi khi lưu tiến độ ôn thẻ Flashcard:", err);
        }
      }

      // Auto advance to next card if enabled
      if (currentIndex < deck.length - 1) {
        setSelectedCardId(deck[currentIndex + 1].id);
      }
    },
    [currentIndex, deck]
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
    <div className="flex flex-col h-full bg-slate-100/70 dark:bg-slate-950 font-sans overflow-hidden">
      {/* 0. Top Bar: Back to SRS Hub & Mode Switch */}
      <header className="w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 z-20 shrink-0">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/srs"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#5B8267] dark:hover:text-[#7ba989] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Trung tâm Ôn tập SRS</span>
          </Link>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Immersion Flashcard Studio
          </span>

          {/* Active Status Badge if selected */}
          {titleParam && (
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
              statusParam === "overdue"
                ? "bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                : statusParam === "dueToday"
                ? "bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                : statusParam === "weak"
                ? "bg-pink-100 dark:bg-pink-950/70 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800"
                : statusParam === "learning"
                ? "bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                : statusParam === "mastered"
                ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                : "bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800"
            }`}>
              <span>Chế độ: {titleParam} ({deck.length} từ)</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-slate-500 hidden sm:inline">
            Thẻ <strong className="text-slate-900 dark:text-white font-bold">{currentIndex + 1}</strong> / {deck.length} ({completedCount} đã duyệt)
          </span>

          <Link
            href={
              wordsParam
                ? `/srs/quiz?words=${wordsParam}${statusParam ? `&status=${statusParam}` : ""}${titleParam ? `&title=${encodeURIComponent(titleParam)}` : ""}`
                : "/srs/quiz"
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] transition-colors border border-[#5B8267]/20"
          >
            <BrainCircuit className="w-3.5 h-3.5" />
            <span>Chuyển sang làm Quiz</span>
          </Link>
        </div>
        </div>
      </header>

      {/* 1. Main 2-Column Content Studio */}
      <main className="flex-1 min-h-0 w-full px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 flex flex-col lg:flex-row gap-5 overflow-y-auto lg:overflow-hidden">
        {/* Left Column: Cards Sidebar (Cố định ở bên trái, không chạy theo khi cuộn bên phải) */}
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

        {/* Right Column: Immersion Studio (Cuộn độc lập khi người dùng cuộn chuột xem chi tiết) */}
        <div className="flex-1 min-w-0 lg:h-full lg:overflow-y-auto pr-0 lg:pr-1 pb-6 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
          <ImmersionVideoStudio
            card={currentCard}
            currentIndex={currentIndex}
            totalCards={deck.length}
            completedCount={completedCount}
            onPrevious={handlePrevious}
            onNext={handleNext}
            onRate={handleRate}
          />
        </div>
      </main>



    </div>
  );
}

export default function SrsFlashcardsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="w-8 h-8 rounded-full border-2 border-[#5B8267] border-t-transparent animate-spin" />
        </div>
      }
    >
      <SrsFlashcardsContent />
    </Suspense>
  );
}
