"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search, Volume2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  FlashcardSessionDto,
  FlashcardSessionSummaryDto,
} from "@/types/srs-api";
import { getCompactStatusVisual } from "./srs-history-session-list";
import { SrsResultRing, ResultRingTone } from "./srs-result-ring";

type FlashcardRatingFilter = "ALL" | "Forgot" | "Hard" | "Easy" | "Unrated";

function getRatingVisual(rating?: string | null) {
  switch (rating) {
    case "Easy":
      return {
        label: "Nhớ dễ",
        accentBar: "before:bg-[#5B8267] dark:before:bg-[#84b291]",
        badgeClass:
          "bg-[#f3f7f4] text-[#35533F] border-[#c7dccd] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/50",
      };
    case "Hard":
      return {
        label: "Hơi khó",
        accentBar: "before:bg-amber-500",
        badgeClass:
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/45 dark:text-amber-300 dark:border-amber-800/70",
      };
    case "Forgot":
      return {
        label: "Quên",
        accentBar: "before:bg-rose-500",
        badgeClass:
          "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/45 dark:text-rose-300 dark:border-rose-800/70",
      };
    default:
      return {
        label: "Chưa đánh giá",
        accentBar: "before:bg-slate-300 dark:before:bg-slate-600",
        badgeClass:
          "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
      };
  }
}

interface FlashcardResultDetailBodyProps {
  sessionDetail: FlashcardSessionDto | null;
  summaryFallback: FlashcardSessionSummaryDto | null;
  onNavigateAway?: () => void;
}

export function FlashcardResultDetailBody({
  sessionDetail,
  summaryFallback,
  onNavigateAway,
}: FlashcardResultDetailBodyProps) {
  const [ratingFilter, setRatingFilter] = useState<FlashcardRatingFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Hủy đọc âm nếu đóng modal
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeakJapanese = (
    e: React.MouseEvent,
    cardKey: string,
    text: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (speakingId === cardKey && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ja-JP";
    utterance.rate = 0.88;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(cardKey);
    window.speechSynthesis.speak(utterance);
  };

  const status =
    sessionDetail?.status || summaryFallback?.status || "Completed";
  const statusVisual = getCompactStatusVisual(status);
  const isCompleted = status === "Completed";
  const cards = sessionDetail?.cards ?? sessionDetail?.items ?? [];
  const totalItems =
    sessionDetail?.totalItems ?? summaryFallback?.totalItems ?? cards.length;
  const completedItems =
    summaryFallback?.completedItems ??
    cards.filter((c) => Boolean(c.rating)).length;

  const stats = useMemo(() => {
    let easy = 0;
    let hard = 0;
    let forgot = 0;
    let unrated = 0;
    for (const c of cards) {
      if (c.rating === "Easy") easy++;
      else if (c.rating === "Hard") hard++;
      else if (c.rating === "Forgot") forgot++;
      else unrated++;
    }
    const ratedTotal = easy + hard + forgot;
    const denom = Math.max(1, ratedTotal);
    const easyPct = ratedTotal > 0 ? Math.round((easy / denom) * 100) : 0;
    const hardPct = ratedTotal > 0 ? Math.round((hard / denom) * 100) : 0;
    const forgotPct =
      ratedTotal > 0 ? Math.max(0, 100 - easyPct - hardPct) : 0;
    return { easy, hard, forgot, unrated, ratedTotal, easyPct, hardPct, forgotPct };
  }, [cards]);

  const progressPct =
    totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const ringTone: ResultRingTone = isCompleted
    ? "sage"
    : status === "InProgress"
    ? "blue"
    : status === "Expired"
    ? "amber"
    : "slate";

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((c) => {
      if (ratingFilter === "Easy" && c.rating !== "Easy") return false;
      if (ratingFilter === "Hard" && c.rating !== "Hard") return false;
      if (ratingFilter === "Forgot" && c.rating !== "Forgot") return false;
      if (ratingFilter === "Unrated" && Boolean(c.rating)) return false;

      if (q) {
        const hay = `${c.expression || ""} ${c.reading || ""} ${c.meaning || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cards, ratingFilter, searchQuery]);

  const toggleInteractiveRating = (target: "Easy" | "Hard" | "Forgot") => {
    setRatingFilter((prev) => (prev === target ? "ALL" : target));
  };

  const sm2Note = isCompleted
    ? stats.unrated > 0
      ? "Thẻ đã đánh giá được cập nhật lịch SM-2."
      : "Tất cả thẻ đã được cập nhật lịch ôn SM-2."
    : status === "Canceled"
    ? "Lịch SM-2 của thẻ chưa chấm được bảo toàn."
    : "Các thẻ đã đánh giá trước khi hết hạn đã được lưu lịch SM-2.";

  return (
    <div className="space-y-4">
      {/* 1. UNIFIED HERO MASTERY CARD (Gộp toàn bộ 8 ô rời rạc cũ thành 1 khối trực quan) */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/35 p-4 sm:p-5 flex flex-col sm:flex-row items-center sm:items-stretch gap-4 sm:gap-5">
        <div className="flex flex-col items-center justify-center shrink-0">
          <SrsResultRing
            percentage={progressPct}
            primaryLabel={`${progressPct}%`}
            secondaryLabel={`${completedItems}/${totalItems} thẻ`}
            tone={ringTone}
            size={96}
            strokeWidth={8}
          />
        </div>

        <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-3">
          {/* Top Status + SM-2 Note */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                statusVisual.badgeClass
              )}
            >
              <span
                className={cn("w-1.5 h-1.5 rounded-full", statusVisual.dotClass)}
              />
              <span>{statusVisual.label}</span>
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {sm2Note}
            </span>
          </div>

          {/* Stacked Segmented Bar + 3 Clickable Rating Filter Tiles */}
          {stats.ratedTotal > 0 ? (
            <div className="space-y-2.5">
              <div className="w-full h-2.5 rounded-full overflow-hidden bg-slate-200/80 dark:bg-slate-800 flex gap-0.5">
                {stats.easy > 0 && (
                  <div
                    className="h-full bg-[#5B8267] dark:bg-[#84b291] transition-all"
                    style={{ width: `${(stats.easy / stats.ratedTotal) * 100}%` }}
                    title={`Nhớ dễ: ${stats.easy}`}
                  />
                )}
                {stats.hard > 0 && (
                  <div
                    className="h-full bg-amber-500 transition-all"
                    style={{ width: `${(stats.hard / stats.ratedTotal) * 100}%` }}
                    title={`Hơi khó: ${stats.hard}`}
                  />
                )}
                {stats.forgot > 0 && (
                  <div
                    className="h-full bg-rose-500 transition-all"
                    style={{
                      width: `${(stats.forgot / stats.ratedTotal) * 100}%`,
                    }}
                    title={`Quên: ${stats.forgot}`}
                  />
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => toggleInteractiveRating("Easy")}
                  className={cn(
                    "text-left rounded-xl border px-3 py-2 transition-all cursor-pointer",
                    ratingFilter === "Easy"
                      ? "bg-[#f3f7f4] dark:bg-[#5B8267]/30 border-[#5B8267] dark:border-[#a3c4ad] ring-2 ring-[#5B8267]/20"
                      : "bg-white dark:bg-slate-900/90 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/60"
                  )}
                >
                  <span className="block text-[10.5px] font-bold text-[#35533F] dark:text-[#b5dec0] truncate">
                    Nhớ dễ
                  </span>
                  <div className="flex items-baseline justify-between gap-1 mt-0.5">
                    <span className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-white">
                      {stats.easy}
                    </span>
                    <span className="text-[10.5px] font-mono font-semibold text-slate-400">
                      {stats.easyPct}%
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => toggleInteractiveRating("Hard")}
                  className={cn(
                    "text-left rounded-xl border px-3 py-2 transition-all cursor-pointer",
                    ratingFilter === "Hard"
                      ? "bg-amber-50 dark:bg-amber-950/50 border-amber-500 ring-2 ring-amber-500/20"
                      : "bg-white dark:bg-slate-900/90 border-slate-200/80 dark:border-slate-800 hover:border-amber-400/70"
                  )}
                >
                  <span className="block text-[10.5px] font-bold text-amber-700 dark:text-amber-300 truncate">
                    Hơi khó
                  </span>
                  <div className="flex items-baseline justify-between gap-1 mt-0.5">
                    <span className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-white">
                      {stats.hard}
                    </span>
                    <span className="text-[10.5px] font-mono font-semibold text-slate-400">
                      {stats.hardPct}%
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => toggleInteractiveRating("Forgot")}
                  className={cn(
                    "text-left rounded-xl border px-3 py-2 transition-all cursor-pointer",
                    ratingFilter === "Forgot"
                      ? "bg-rose-50 dark:bg-rose-950/50 border-rose-500 ring-2 ring-rose-500/20"
                      : "bg-white dark:bg-slate-900/90 border-slate-200/80 dark:border-slate-800 hover:border-rose-400/70"
                  )}
                >
                  <span className="block text-[10.5px] font-bold text-rose-700 dark:text-rose-300 truncate">
                    Quên
                  </span>
                  <div className="flex items-baseline justify-between gap-1 mt-0.5">
                    <span className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-white">
                      {stats.forgot}
                    </span>
                    <span className="text-[10.5px] font-mono font-semibold text-slate-400">
                      {stats.forgotPct}%
                    </span>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chưa có thẻ nào được đánh giá trong phiên này.
            </p>
          )}
        </div>
      </div>

      {/* 2. STICKY FILTER & QUICK SEARCH BAR */}
      {cards.length > 0 && (
        <div className="sticky -top-4 sm:-top-5 z-20 -mx-3.5 sm:-mx-5 px-3.5 sm:px-5 py-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-y border-slate-100 dark:border-slate-800/90 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "Tất cả", count: cards.length },
                ...(stats.forgot > 0
                  ? [{ id: "Forgot" as const, label: "Quên", count: stats.forgot }]
                  : []),
                ...(stats.hard > 0
                  ? [{ id: "Hard" as const, label: "Hơi khó", count: stats.hard }]
                  : []),
                ...(stats.easy > 0
                  ? [{ id: "Easy" as const, label: "Nhớ dễ", count: stats.easy }]
                  : []),
                ...(stats.unrated > 0
                  ? [
                      {
                        id: "Unrated" as const,
                        label: "Chưa đánh giá",
                        count: stats.unrated,
                      },
                    ]
                  : []),
              ] as Array<{
                id: FlashcardRatingFilter;
                label: string;
                count: number;
              }>
            ).map((tab) => {
              const isActive = ratingFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRatingFilter(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer",
                    isActive
                      ? tab.id === "Forgot"
                        ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                        : tab.id === "Hard"
                        ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800"
                        : "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#35533F] dark:text-[#b5dec0] border-[#5B8267]/35 dark:border-[#7da78c]/55"
                      : "bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[11px] opacity-80">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {cards.length >= 6 && (
            <div className="relative w-full sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm từ, cách đọc, nghĩa..."
                className="w-full pl-8 pr-7 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. 2-COLUMN VOCABULARY REVIEW CARDS WITH 1-CLICK AUDIO */}
      {cards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/25 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Phiên Flashcard này không còn lưu danh sách thẻ chi tiết sau khi hủy.
        </div>
      ) : filteredCards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/20 py-10 px-4 text-center space-y-2">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Không tìm thấy thẻ từ vựng phù hợp
          </p>
          <button
            type="button"
            onClick={() => {
              setRatingFilter("ALL");
              setSearchQuery("");
            }}
            className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#5B8267] cursor-pointer transition-colors"
          >
            Xem tất cả thẻ
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filteredCards.map((card, idx) => {
            const rv = getRatingVisual(card.rating);
            const targetSavedItemId = card.savedItemId || card.id || "";
            const cardKey = `${targetSavedItemId || card.expression}-${idx}`;
            const isSpeaking = speakingId === cardKey;
            const speakText = card.expression || card.reading || "";

            const innerContent = (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="font-japanese text-base sm:text-[17px] font-black text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors leading-snug">
                        {card.expression || "--"}
                      </span>
                      {card.reading && card.reading !== card.expression && (
                        <span className="font-japanese text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                          {card.reading}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {card.meaning || "--"}
                    </p>
                  </div>

                  {speakText && (
                    <button
                      type="button"
                      onClick={(e) => handleSpeakJapanese(e, cardKey, speakText)}
                      aria-label={`Nghe phát âm ${speakText}`}
                      title={isSpeaking ? "Dừng phát âm" : "Nghe phát âm tiếng Nhật"}
                      className={cn(
                        "w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer",
                        isSpeaking
                          ? "bg-[#5B8267] text-white border-[#5B8267] animate-pulse"
                          : "bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-slate-700 hover:border-[#5B8267] hover:text-[#5B8267] dark:hover:text-[#b5dec0]"
                      )}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="pt-2 mt-auto border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10.5px] font-bold border",
                      rv.badgeClass
                    )}
                  >
                    {rv.label}
                  </span>

                  {targetSavedItemId && (
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-slate-400 group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors">
                      <span>Lịch sử từ</span>
                      <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  )}
                </div>
              </>
            );

            const sharedCardClass = cn(
              "group relative rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-3.5 pl-4.5 flex flex-col justify-between gap-2.5 overflow-hidden transition-colors before:absolute before:inset-y-0 before:left-0 before:w-1",
              rv.accentBar
            );

            return targetSavedItemId ? (
              <Link
                key={cardKey}
                href={`/srs/detail/${encodeURIComponent(targetSavedItemId)}`}
                onClick={onNavigateAway}
                className={cn(
                  sharedCardClass,
                  "hover:border-[#5B8267]/60 hover:bg-slate-50/70 dark:hover:bg-slate-800/60"
                )}
              >
                {innerContent}
              </Link>
            ) : (
              <div key={cardKey} className={sharedCardClass}>
                {innerContent}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
