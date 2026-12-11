"use client";

import React from "react";
import {
  Search,
  Check,
  Circle,
  Play,
  Layers,
  X,
  Film,
  Info,
} from "lucide-react";
import { ImmersionFlashcard } from "@/types/srs";
import { SkippedItemDto } from "@/types/srs-api";

interface FlashcardDeckSidebarProps {
  cards: ImmersionFlashcard[];
  selectedCardId: string;
  onSelectCard: (card: ImmersionFlashcard) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  autoPlayNext?: boolean;
  onToggleAutoPlay?: () => void;
  shortcutsEnabled?: boolean;
  onToggleShortcuts?: () => void;
  completedCount: number;
  skippedItems?: SkippedItemDto[];
  onOpenSkippedNotice?: () => void;
  className?: string;
}

export const FlashcardDeckSidebar: React.FC<FlashcardDeckSidebarProps> = ({
  cards,
  selectedCardId,
  onSelectCard,
  searchQuery,
  onSearchChange,
  completedCount,
  skippedItems = [],
  onOpenSkippedNotice,
  className,
}) => {
  return (
    <aside className={`w-full lg:w-[240px] xl:w-[265px] 2xl:w-[295px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col shrink-0 overflow-hidden max-lg:h-[360px] lg:h-full ${className || ""}`}>
      {/* 1. Header */}
      <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="w-4 h-4 text-slate-500 shrink-0" />
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
              Thẻ từ vựng ({cards.length})
            </h2>
          </div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
            {completedCount} Đã duyệt
          </span>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm kiếm romaji, kanji..."
            className="w-full pl-8 pr-7 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 placeholder-slate-400 border border-slate-200 dark:border-slate-700 focus:border-[#5B8267] focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Cards List */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
        {cards.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            Không tìm thấy thẻ từ vựng phù hợp
          </div>
        ) : (
          cards.map((card) => {
            const isActive = card.id === selectedCardId;
            const isCompleted = card.status === "completed";
            const clipsCount = card.videoClips?.length || 1;

            if (isActive) {
              return (
                <div
                  key={card.id}
                  onClick={() => onSelectCard(card)}
                  className="p-3.5 rounded-xl border-2 border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 cursor-pointer shadow-xs transition-all text-left"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#b5dec0]">
                      THẺ {card.cardIndex} · ĐANG HỌC
                    </span>
                    <div className="w-5 h-5 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-xs shrink-0">
                      <Play className="w-2.5 h-2.5 fill-white" />
                    </div>
                  </div>

                  <h3 className="font-japanese text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                    {card.word}
                  </h3>
                  {card.reading && card.reading !== card.word && (
                    <p className="font-japanese text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {card.reading}
                    </p>
                  )}

                  <div className="mt-2.5 pt-2 border-t border-[#5B8267]/20 flex items-center justify-between text-[11px] text-slate-500">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="truncate">{card.clipInterval}</span>
                      {clipsCount > 1 && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] flex items-center gap-0.5 shrink-0">
                          <Film className="w-2.5 h-2.5" />
                          {clipsCount} clips
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-medium text-[#5B8267] dark:text-[#b5dec0] shrink-0">
                      <Check className="w-3 h-3 stroke-[2.5]" />
                      <span>Đã chọn</span>
                    </span>
                  </div>
                </div>
              );
            }

            if (isCompleted) {
              return (
                <div
                  key={card.id}
                  onClick={() => onSelectCard(card)}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer transition-all text-left group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      THẺ {card.cardIndex} · HOÀN THÀNH
                    </span>
                    <div className="w-5 h-5 rounded-full bg-[#5B8267] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <h3 className="font-japanese text-sm sm:text-[15px] font-bold text-slate-800 dark:text-slate-200 leading-snug truncate">
                      {card.word}
                    </h3>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                      vừa ôn
                    </span>
                  </div>
                  {card.reading && card.reading !== card.word && (
                    <p className="font-japanese text-xs text-slate-400 mt-0.5 truncate">
                      {card.reading}
                    </p>
                  )}

                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate pr-2">{card.meaning}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {clipsCount > 1 && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center gap-0.5">
                          <Film className="w-2.5 h-2.5" />
                          {clipsCount}
                        </span>
                      )}
                      <span>{card.timestamp}</span>
                    </div>
                  </div>
                </div>
              );
            }

            // Pending
            return (
              <div
                key={card.id}
                onClick={() => onSelectCard(card)}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer transition-all text-left group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    THẺ {card.cardIndex}
                  </span>
                  <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                </div>

                <h3 className="font-japanese text-sm sm:text-[15px] font-bold text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors leading-snug truncate">
                  {card.word}
                </h3>
                {card.reading && card.reading !== card.word && (
                  <p className="font-japanese text-xs text-slate-400 mt-0.5 truncate">
                    {card.reading}
                  </p>
                )}

                <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="truncate pr-2">{card.meaning}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {clipsCount > 1 && (
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center gap-0.5">
                        <Film className="w-2.5 h-2.5" />
                        {clipsCount}
                      </span>
                    )}
                    <span>{card.timestamp}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {skippedItems.length > 0 && (
          <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Info className="w-3 h-3 shrink-0" />
                Bỏ qua ({skippedItems.length}) · Chưa nghe video
              </span>
              {onOpenSkippedNotice && (
                <button
                  type="button"
                  onClick={onOpenSkippedNotice}
                  className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 hover:underline underline-offset-2 cursor-pointer shrink-0"
                >
                  Chi tiết
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              {skippedItems.map((item, idx) => (
                <div
                  key={`${item.expression}-${idx}`}
                  className="p-2.5 rounded-xl border border-amber-200/70 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-japanese text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                      {item.expression}
                    </div>
                    {item.reading && item.reading !== item.expression && (
                      <div className="font-japanese text-[10px] text-slate-400 truncate">
                        {item.reading}
                      </div>
                    )}
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100/80 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 shrink-0">
                    Chưa nghe video
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
