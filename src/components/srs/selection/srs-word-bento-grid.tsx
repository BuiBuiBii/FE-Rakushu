"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Volume2,
  Video,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ArrowUpRight,
  Trash2,
  List,
  LayoutGrid,
  Check,
  Flame,
  Headphones,
  FolderKanban,
  Lock,
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import {
  DEFAULT_SRS_PAGE_SIZE,
  SRS_PAGE_SIZE_OPTIONS,
  getCachedSrsPageSize,
  setCachedSrsPageSize,
  markSrsInternalNavigation,
} from "@/lib/srs-page-size-cache";
import { cn } from "@/lib/utils";
import { SrsVocabularyListView } from "./srs-vocabulary-list-view";
import {
  getSrsMetadataBadges,
  resolveSrsDuePresentation,
  speakJapaneseWord,
} from "./srs-word-presentation";

type VocabBankViewMode = "list" | "grid";
const VIEW_MODE_STORAGE_KEY = "srs_vocab_bank_view_mode";

interface SrsWordBentoGridProps {
  words: SavedSrsWord[];
  selectedWordIds: string[];
  mandatoryWordIds?: string[];
  isSelectionFull?: boolean;
  onToggleSelect: (id: string) => void;
  onPreviewVideo?: (word: SavedSrsWord) => void;
  onPracticeFlashcard?: (word: SavedSrsWord) => void;
  onPracticeQuiz?: (word: SavedSrsWord) => void;
  onOpenDetail?: (word: SavedSrsWord) => void;
  onDeleteWord?: (word: SavedSrsWord) => void;
  sortBy?: "saved" | "due" | "leech" | "mastered" | "alphabetical";
  sortOrder?: "asc" | "desc";
  onToggleSortOrder?: () => void;
  sortCycleOrder?: "asc" | "desc";
  onToggleCycleSort?: () => void;
  isDueOnlyTab?: boolean;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  filterKey?: string;
}

interface CompactWordCardProps {
  word: SavedSrsWord;
  isSelected: boolean;
  isMandatory?: boolean;
  isSelectionFull?: boolean;
  onToggleSelect: (id: string) => void;
  onOpenDetail?: (word: SavedSrsWord) => void;
  onPreviewVideo?: (word: SavedSrsWord) => void;
  onDeleteWord?: (word: SavedSrsWord) => void;
}

function CompactWordCard({
  word,
  isSelected,
  isMandatory = false,
  isSelectionFull = false,
  onToggleSelect,
  onOpenDetail,
  onPreviewVideo,
  onDeleteWord,
}: CompactWordCardProps) {
  const due = resolveSrsDuePresentation(word);
  const meta = getSrsMetadataBadges(word);
  const isSelectionBlocked = isSelectionFull && !isSelected && !isMandatory;

  return (
    <div
      onClick={() => {
        if (!due.isUnavailable) onToggleSelect(word.id);
      }}
      className={cn(
        "rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all bg-white dark:bg-[#121922]",
        due.isUnavailable
          ? "border-rose-200/80 dark:border-rose-800/60 bg-rose-50/30 dark:bg-rose-950/15 opacity-90"
          : isSelected
            ? "border-[#5B8267] ring-2 ring-[#5B8267]/20 bg-[#5B8267]/[0.04] dark:bg-[#5B8267]/12 cursor-pointer"
            : isSelectionBlocked
              ? "border-slate-200/80 dark:border-slate-700/70 opacity-55 cursor-not-allowed shadow-xs"
              : "border-slate-200/80 dark:border-slate-700/70 hover:border-[#5B8267]/50 cursor-pointer shadow-xs"
      )}
    >
      {/* Top Row: Checkbox + Due Badge */}
      <div className="flex items-start justify-between gap-2">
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
            "w-5 h-5 rounded-md border flex items-center justify-center transition-all shrink-0 mt-0.5",
            due.isUnavailable
              ? "border-slate-200 dark:border-slate-700 opacity-40 cursor-not-allowed"
              : isMandatory
                ? "bg-rose-600 border-rose-600 text-white cursor-not-allowed"
                : isSelected
                  ? "bg-[#5B8267] border-[#5B8267] text-white"
                  : isSelectionBlocked
                    ? "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151f28] opacity-50 cursor-not-allowed"
                    : "border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-[#151f28]"
          )}
        >
          {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
        </button>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {isMandatory && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white border border-rose-700">
              <Lock className="w-3 h-3" />
              Bắt buộc ôn
            </span>
          )}
          {(word.recentEncounterCount ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
              <Headphones className="w-2.5 h-2.5" />
              {word.recentEncounterCount}x
            </span>
          )}
          <span
            className={cn(
              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border",
              due.badgeClass
            )}
          >
            {due.tone === "unavailable" || due.tone === "overdue" ? (
              <AlertTriangle className="w-3 h-3" />
            ) : due.tone === "due_today" ? (
              <Flame className="w-3 h-3" />
            ) : due.tone === "mastered" ? (
              <CheckCircle2 className="w-3 h-3" />
            ) : (
              <Clock className="w-3 h-3" />
            )}
            {due.label}
          </span>
        </div>
      </div>

      {/* Main Typography Content */}
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="text-lg font-extrabold font-japanese text-slate-900 dark:text-slate-100 leading-snug break-words">
              {word.word}
            </h4>
            {word.reading && word.reading !== word.word && (
              <p className="text-xs font-japanese text-slate-500 dark:text-slate-400">
                {word.reading}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={(e) => speakJapaneseWord(word.word, e)}
            title="Phát âm"
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 hover:bg-[#5B8267]/15 hover:text-[#5B8267] transition-colors shrink-0"
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <p className="text-sm text-slate-700 dark:text-slate-200 font-medium line-clamp-2">
          {word.meaning || "Chưa có nghĩa tiếng Việt"}
        </p>

        {/* Taxonomy Pills */}
        {(meta.typeLabel || meta.jlptLabel || meta.collectionLabel) && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {meta.typeLabel && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0]">
                {meta.typeLabel}
              </span>
            )}
            {meta.jlptLabel && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
                {meta.jlptLabel}
              </span>
            )}
            {meta.collectionLabel && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 max-w-full truncate">
                <FolderKanban className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                <span className="truncate">{meta.collectionLabel}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer: SM-2 Stats + Actions */}
      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
          Ôn {word.sm2State?.repetitions ?? 0} · Quên {word.sm2State?.lapses ?? 0}
        </div>

        <div className="flex items-center gap-1.5">
          {onPreviewVideo && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreviewVideo(word);
              }}
              title="Xem clip ngữ cảnh"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151f28] text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-[#5B8267] hover:text-[#5B8267] transition-colors"
            >
              <Video className="w-3 h-3" />
              <span>Clip</span>
            </button>
          )}
          {due.isUnavailable && onDeleteWord && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteWord(word);
              }}
              title="Xóa từ khỏi sổ tay"
              className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300 hover:bg-rose-100 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
          <Link
            href={`/srs/detail/${word.id}`}
            onClick={(e) => {
              e.stopPropagation();
              markSrsInternalNavigation();
              onOpenDetail?.(word);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#5B8267] hover:text-white text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <span>Chi tiết</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export const SrsWordBentoGrid: React.FC<SrsWordBentoGridProps> = ({
  words,
  selectedWordIds,
  mandatoryWordIds = [],
  isSelectionFull = false,
  onToggleSelect,
  onPreviewVideo,
  onOpenDetail,
  onDeleteWord,
  sortBy,
  sortOrder,
  onToggleSortOrder,
  sortCycleOrder,
  onToggleCycleSort,
  isDueOnlyTab,
  pageSize: propPageSize,
  onPageSizeChange: propOnPageSizeChange,
  filterKey,
}) => {
  const [internalPageSize, setInternalPageSize] = useState<number>(() =>
    getCachedSrsPageSize() || DEFAULT_SRS_PAGE_SIZE
  );
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [viewMode, setViewMode] = useState<VocabBankViewMode>("list");
  const mandatoryIdSet = useMemo(
    () => new Set(mandatoryWordIds),
    [mandatoryWordIds]
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (saved === "grid" || saved === "list") {
        setViewMode(saved);
      }
    } catch {}
  }, []);

  const handleChangeViewMode = (mode: VocabBankViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {}
  };

  const currentSortBy = sortBy ?? (isDueOnlyTab ? "due" : "saved");
  const currentSortOrder =
    sortOrder ??
    sortCycleOrder ??
    (currentSortBy === "due" || currentSortBy === "alphabetical"
      ? "asc"
      : "desc");
  const handleToggleSort = onToggleSortOrder ?? onToggleCycleSort;

  const sortOrderLabel = useMemo(() => {
    switch (currentSortBy) {
      case "due":
        return currentSortOrder === "asc"
          ? "Ưu tiên sắp tới hạn"
          : "Ưu tiên hạn còn xa";
      case "leech":
        return currentSortOrder === "desc" ? "Hay quên nhất" : "Ít quên nhất";
      case "mastered":
        return currentSortOrder === "desc"
          ? "Thuộc vững nhất"
          : "Mới học gần đây";
      case "alphabetical":
        return currentSortOrder === "asc" ? "A → Z" : "Z → A";
      default:
        return currentSortOrder === "desc" ? "Mới lưu trước" : "Lưu lâu trước";
    }
  }, [currentSortBy, currentSortOrder]);

  const pageSize = propPageSize ?? internalPageSize;
  const totalPages = Math.max(1, Math.ceil(words.length / pageSize));

  useEffect(() => {
    setCurrentPage(1);
  }, [filterKey, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const handlePageSizeChange = (nextSize: number) => {
    setCachedSrsPageSize(nextSize);
    if (propOnPageSizeChange) {
      propOnPageSizeChange(nextSize);
    } else {
      setInternalPageSize(nextSize);
    }
  };

  const paginatedWords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return words.slice(start, start + pageSize);
  }, [words, currentPage, pageSize]);

  const startItem = words.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, words.length);

  return (
    <div className="space-y-3.5">
      {/* Toolbar: Count, View Switcher, Sort Order, Page Size */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <span className="font-medium text-slate-500 dark:text-slate-400">
          Hiển thị{" "}
          <strong className="text-slate-800 dark:text-slate-100">
            {startItem}–{endItem}
          </strong>{" "}
          trong tổng số{" "}
          <strong className="text-slate-800 dark:text-slate-100">
            {words.length}
          </strong>{" "}
          đơn vị
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {/* View mode toggle: List (default) vs Compact Grid */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121922] p-0.5">
            <button
              type="button"
              onClick={() => handleChangeViewMode("list")}
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors",
                viewMode === "list"
                  ? "bg-[#5B8267] text-white shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              <List className="w-3.5 h-3.5" />
              <span>Danh sách</span>
            </button>
            <button
              type="button"
              onClick={() => handleChangeViewMode("grid")}
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors",
                viewMode === "grid"
                  ? "bg-[#5B8267] text-white shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Thẻ gọn</span>
            </button>
          </div>

          {handleToggleSort && (
            <button
              type="button"
              onClick={handleToggleSort}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121922] text-slate-600 dark:text-slate-300 font-semibold hover:border-[#5B8267] transition-colors"
            >
              {currentSortOrder === "desc" ? (
                <ArrowDownWideNarrow className="w-3.5 h-3.5 text-[#5B8267]" />
              ) : (
                <ArrowUpNarrowWide className="w-3.5 h-3.5 text-[#5B8267]" />
              )}
              <span>{sortOrderLabel}</span>
            </button>
          )}

          <div>
            <select
              aria-label="Số mục mỗi trang"
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121922] text-slate-700 dark:text-slate-200 font-semibold leading-normal focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 cursor-pointer"
            >
              {SRS_PAGE_SIZE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} / trang
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content View: Clean List or Compact Typography Grid (zero thumbnails) */}
      {viewMode === "list" ? (
        <SrsVocabularyListView
          words={paginatedWords}
          selectedWordIds={selectedWordIds}
          mandatoryWordIds={mandatoryWordIds}
          isSelectionFull={isSelectionFull}
          onToggleSelect={onToggleSelect}
          onPreviewVideo={onPreviewVideo}
          onOpenDetail={onOpenDetail}
          onDeleteWord={onDeleteWord}
          startIndex={(currentPage - 1) * pageSize}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {paginatedWords.map((word) => (
            <CompactWordCard
              key={word.id}
              word={word}
              isSelected={selectedWordIds.includes(word.id)}
              isMandatory={mandatoryIdSet.has(word.id)}
              isSelectionFull={isSelectionFull}
              onToggleSelect={onToggleSelect}
              onOpenDetail={onOpenDetail}
              onPreviewVideo={onPreviewVideo}
              onDeleteWord={onDeleteWord}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Trang {currentPage} / {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121922] text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-[#5B8267] transition-colors"
              aria-label="Trang trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121922] text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-[#5B8267] transition-colors"
              aria-label="Trang sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
