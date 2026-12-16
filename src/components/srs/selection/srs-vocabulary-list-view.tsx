"use client";

import React from "react";
import Link from "next/link";
import {
  Volume2,
  Video,
  Trash2,
  ArrowUpRight,
  Headphones,
  Check,
  AlertTriangle,
  Flame,
  Clock,
  CheckCircle2,
  FolderKanban,
  Lock,
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import { markSrsInternalNavigation } from "@/lib/srs-page-size-cache";
import { cn } from "@/lib/utils";
import {
  getSrsMetadataBadges,
  resolveSrsDuePresentation,
  speakJapaneseWord,
} from "./srs-word-presentation";

export interface SrsVocabularyListViewProps {
  words: SavedSrsWord[];
  selectedWordIds: string[];
  mandatoryWordIds?: string[];
  isSelectionFull?: boolean;
  onToggleSelect: (id: string) => void;
  onPreviewVideo?: (word: SavedSrsWord) => void;
  onOpenDetail?: (word: SavedSrsWord) => void;
  onDeleteWord?: (word: SavedSrsWord) => void;
  startIndex?: number;
}

function DueIcon({ tone }: { tone: ReturnType<typeof resolveSrsDuePresentation>["tone"] }) {
  if (tone === "unavailable" || tone === "overdue") {
    return <AlertTriangle className="w-3 h-3 shrink-0" />;
  }
  if (tone === "due_today") {
    return <Flame className="w-3 h-3 shrink-0" />;
  }
  if (tone === "mastered") {
    return <CheckCircle2 className="w-3 h-3 shrink-0" />;
  }
  return <Clock className="w-3 h-3 shrink-0" />;
}

export function SrsVocabularyListView({
  words,
  selectedWordIds,
  mandatoryWordIds = [],
  isSelectionFull = false,
  onToggleSelect,
  onPreviewVideo,
  onOpenDetail,
  onDeleteWord,
  startIndex = 0,
}: SrsVocabularyListViewProps) {
  const mandatoryIdSet = new Set(mandatoryWordIds);

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#121922] overflow-hidden shadow-xs">
      {/* Desktop / Tablet Table Header */}
      <div className="hidden md:grid md:grid-cols-[36px_minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,1.05fr)_152px_142px] items-center gap-2.5 lg:gap-3 px-4 py-2.5 bg-slate-50/90 dark:bg-[#151f28] border-b border-slate-200/80 dark:border-slate-700/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        <span className="text-center">#</span>
        <span>Từ vựng / Cách đọc</span>
        <span>Ý nghĩa &amp; Ngữ cảnh</span>
        <span>Phân loại &amp; Collection</span>
        <span>Trạng thái SM-2</span>
        <span className="text-right">Thao tác</span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {words.map((word, idx) => {
          const isSelected = selectedWordIds.includes(word.id);
          const isMandatory = mandatoryIdSet.has(word.id);
          const isSelectionBlocked =
            isSelectionFull && !isSelected && !isMandatory;
          const due = resolveSrsDuePresentation(word);
          const meta = getSrsMetadataBadges(word);

          return (
            <div
              key={word.id}
              onClick={() => {
                if (!due.isUnavailable) {
                  onToggleSelect(word.id);
                }
              }}
              className={cn(
                "grid grid-cols-1 md:grid-cols-[36px_minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,1.05fr)_152px_142px] items-start md:items-center gap-2.5 lg:gap-3 px-4 py-3 transition-colors",
                due.isUnavailable
                  ? "bg-rose-50/30 dark:bg-rose-950/10 opacity-85"
                  : isSelectionBlocked
                    ? "cursor-not-allowed opacity-60"
                    : "cursor-pointer hover:bg-slate-50/90 dark:hover:bg-[#151f28]/80",
                isSelected &&
                  !due.isUnavailable &&
                  "bg-[#5B8267]/[0.06] dark:bg-[#5B8267]/15"
              )}
            >
              {/* Checkbox + Row Index */}
              <div className="flex items-center justify-between md:justify-center gap-2">
                <button
                  type="button"
                  disabled={due.isUnavailable}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!due.isUnavailable) onToggleSelect(word.id);
                  }}
                  aria-label={isMandatory ? `${word.word} - bắt buộc ôn` : `Chọn ${word.word}`}
                  title={isMandatory ? "Từ quá hạn bắt buộc ôn - không thể bỏ chọn" : undefined}
                  className={cn(
                    "w-5 h-5 rounded-md border flex items-center justify-center transition-all shrink-0",
                    due.isUnavailable
                      ? "border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-not-allowed opacity-40"
                      : isMandatory
                        ? "bg-rose-600 border-rose-600 text-white cursor-not-allowed"
                        : isSelectionBlocked
                          ? "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] opacity-50 cursor-not-allowed"
                          : isSelected
                            ? "bg-[#5B8267] border-[#5B8267] text-white shadow-xs"
                            : "border-slate-300 dark:border-slate-600 bg-white dark:bg-[#151f28] hover:border-[#5B8267]"
                  )}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                </button>
                <span className="md:hidden text-[11px] font-mono text-slate-400">
                  #{startIndex + idx + 1}
                </span>
              </div>

              {/* Word + Reading + TTS */}
              <div className="flex items-start gap-2 min-w-0">
                <button
                  type="button"
                  onClick={(e) => speakJapaneseWord(word.word, e)}
                  title="Phát âm"
                  className="mt-0.5 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 hover:bg-[#5B8267]/15 hover:text-[#5B8267] transition-colors shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="text-base font-bold font-japanese text-slate-900 dark:text-slate-100 truncate">
                      {word.word}
                    </span>
                    {word.reading && word.reading !== word.word && (
                      <span className="text-xs font-japanese text-slate-500 dark:text-slate-400 truncate">
                        ({word.reading})
                      </span>
                    )}
                  </div>
                  {(word.recentEncounterCount ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                      <Headphones className="w-2.5 h-2.5" />
                      Nghe {word.recentEncounterCount} lần gần đây
                    </span>
                  )}
                </div>
              </div>

              {/* Meaning */}
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 line-clamp-2">
                  {word.meaning || "—"}
                </p>
                {word.videoTitle?.trim() && (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                    {word.videoTitle}
                    {word.timestamp ? ` · ${word.timestamp}` : ""}
                  </p>
                )}
              </div>

              {/* Taxonomy Badges: Type, JLPT, Collection */}
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                {meta.typeLabel && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/20">
                    {meta.typeLabel}
                  </span>
                )}
                {meta.jlptLabel && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                    {meta.jlptLabel}
                  </span>
                )}
                {meta.collectionLabel && (
                  <span
                    title={meta.collectionLabel}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 max-w-[180px] truncate"
                  >
                    <FolderKanban className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                    <span className="truncate">{meta.collectionLabel}</span>
                  </span>
                )}
                {!meta.typeLabel && !meta.jlptLabel && !meta.collectionLabel && (
                  <span className="text-[11px] text-slate-400 italic">
                    Chưa phân loại
                  </span>
                )}
              </div>

              {/* SM-2 Status & Metrics */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border",
                      due.badgeClass
                    )}
                  >
                    <DueIcon tone={due.tone} />
                    {due.label}
                  </span>
                  {isMandatory && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white border border-rose-700">
                      <Lock className="w-3 h-3" />
                      Bắt buộc ôn
                    </span>
                  )}
                </div>
                <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500 flex items-center gap-2">
                  <span>Ôn: {word.sm2State?.repetitions ?? 0}</span>
                  <span>Quên: {word.sm2State?.lapses ?? 0}</span>
                  {(word.sm2State?.intervalDays ?? 0) > 0 && (
                    <span>{word.sm2State.intervalDays}d</span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-1.5 shrink-0">
                {onPreviewVideo && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPreviewVideo(word);
                    }}
                    title="Xem clip ngữ cảnh"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151f28] text-slate-600 dark:text-slate-300 hover:border-[#5B8267] hover:text-[#5B8267] transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                  </button>
                )}

                {due.isUnavailable && onDeleteWord && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteWord(word);
                    }}
                    title="Xóa khỏi sổ tay"
                    className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300 hover:bg-rose-100 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                <Link
                  href={`/srs/detail/${word.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    markSrsInternalNavigation();
                    onOpenDetail?.(word);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#5B8267] hover:text-white text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Chi tiết</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
