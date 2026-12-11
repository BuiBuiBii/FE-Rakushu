"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Volume2,
  Video,
  Sparkles,
  Check,
  Flame,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Play,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  BrainCircuit,
  History,
  RotateCcw,
  ArrowRight,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ArrowUpRight,
  Activity,
  Trash2,
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";
import { buildWordVariationTimeline, SrsWordHistoryEvent } from "@/lib/srs-word-history";
import { evaluateWordDueStatus, isSrsWordUnavailable } from "@/lib/srs-mapper";
import {
  DEFAULT_SRS_PAGE_SIZE,
  SRS_PAGE_SIZE_OPTIONS,
  getCachedSrsPageSize,
  setCachedSrsPageSize,
  markSrsInternalNavigation,
} from "@/lib/srs-page-size-cache";

interface SrsWordBentoGridProps {
  words: SavedSrsWord[];
  selectedWordIds: string[];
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
}

const DEFAULT_CARDS_PER_PAGE = DEFAULT_SRS_PAGE_SIZE;
const PAGE_SIZE_OPTIONS = SRS_PAGE_SIZE_OPTIONS;

function formatHistoryDate(dateStr?: string): string {
  if (!dateStr) return "Gần đây";
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    const now = new Date();
    const isToday =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    if (isToday) {
      return `Hôm nay, ${hh}:${mm}`;
    }
    const dd = String(d.getDate()).padStart(2, "0");
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mo}/${yyyy}`;
  } catch {
    return dateStr;
  }
}

interface BentoWordCardProps {
  word: SavedSrsWord;
  index: number;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onOpenDetail: (word: SavedSrsWord) => void;
  onPreviewVideo?: (word: SavedSrsWord) => void;
  onPracticeFlashcard?: (word: SavedSrsWord) => void;
  onPracticeQuiz?: (word: SavedSrsWord) => void;
  onDeleteWord?: (word: SavedSrsWord) => void;
}

const BentoWordCard: React.FC<BentoWordCardProps> = ({
  word,
  index,
  isSelected,
  onToggleSelect,
  onOpenDetail,
  onPreviewVideo,
  onPracticeFlashcard,
  onPracticeQuiz,
  onDeleteWord,
}) => {
  const reps = word.sm2State?.repetitions ?? 0;
  const lapses = word.sm2State?.lapses ?? 0;
  const isNewWord = reps === 0 && lapses === 0;
  const intervalDays =
    typeof word.sm2State?.intervalDays === "number"
      ? word.sm2State.intervalDays
      : reps >= 3
      ? 6
      : 1;
  const easeFactor = word.sm2State?.easeFactor ?? 2.5;
  const retentionScore = word.sm2State?.retentionScore ?? 20;

  const lessonInfo = formatVideoLessonTitle(word.videoTitle);
  const firstClip = word.videoClips?.[0];
  const confirmedNoClips =
    Array.isArray(word.videoClips) && word.videoClips.length === 0;
  const hasTimestamp = Boolean(word.timestamp && word.timestamp.trim());

  // Xây dựng lịch sử biến thiên
  const variation = useMemo(() => buildWordVariationTimeline(word), [word]);

  const handleSpeak = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(word.word);
      utterance.lang = "ja-JP";
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Đánh giá trực tiếp hạn ôn từ dueAt / SM-2 schedule (Quá hạn -> Tới hạn -> Chưa tới hạn)
  const dueEval = evaluateWordDueStatus(word);

  // Màu viền và màu nền thẻ theo 3 cấp độ: Quá hạn (đỏ), Tới hạn (vàng), Chưa tới hạn (xanh tím)
  let borderTheme =
    "border-indigo-200/90 dark:border-indigo-800/70 bg-indigo-50/15 dark:bg-indigo-950/10";
  let statusBadge = (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-indigo-100/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 whitespace-nowrap shrink-0">
      <Clock className="w-2.5 h-2.5 text-indigo-500 dark:text-indigo-400" />
      <span>{dueEval.dueText}</span>
    </span>
  );

  const isUnavailable = isSrsWordUnavailable(word);
  const unavailableLabel = word.isRevoked ? "Đã ngừng sử dụng" : "Đang tạm ẩn";
  const unavailableReason = word.isRevoked
    ? "Ý nghĩa từ vựng này đã ngừng sử dụng. Hãy xóa thẻ khỏi sổ tay SRS."
    : "Từ vựng này đang tạm ẩn vì chưa đủ câu hỏi. Tạm thời không thể chọn ôn tập.";

  if (isUnavailable) {
    borderTheme =
      "border-slate-300/90 dark:border-slate-700 bg-slate-100/75 dark:bg-slate-900/60 opacity-75";
    statusBadge = (
      <span
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold border whitespace-nowrap shrink-0 ${
          word.isRevoked
            ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
            : "bg-slate-200/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700"
        }`}
        title={unavailableReason}
      >
        <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
        <span>{unavailableLabel}</span>
      </span>
    );
  } else if (dueEval.isOverdue) {
    borderTheme =
      "border-rose-300 dark:border-rose-800/80 bg-rose-50/20 dark:bg-rose-950/10";
    statusBadge = (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-2.5 h-2.5 text-rose-500" />
        <span>{dueEval.dueText}</span>
      </span>
    );
  } else if (dueEval.isDueToday) {
    borderTheme =
      "border-amber-300 dark:border-amber-800/80 bg-amber-50/20 dark:bg-amber-950/10";
    statusBadge = (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 whitespace-nowrap shrink-0">
        <Flame className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
        <span>Tới hạn</span>
      </span>
    );
  }

  return (
    <div
      onClick={() => {
        if (!isUnavailable) onToggleSelect(word.id);
      }}
      className={`relative w-full h-[150px] select-none rounded-2xl border-2 p-2.5 sm:p-3 flex flex-col justify-between shadow-2xs transition-all ${
        isUnavailable
          ? `${borderTheme} cursor-default`
          : isSelected
          ? "!border-[#5B8267] dark:!border-[#7da78c] bg-[#5B8267]/5 dark:bg-[#5B8267]/20 shadow-xs hover:shadow-md cursor-pointer"
          : `${borderTheme} hover:shadow-md cursor-pointer`
      }`}
    >
      {/* PHẦN 1 - HÀNG ĐỈNH: Checkbox (trái) + Badge hạn ôn (phải) */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isUnavailable}
            onClick={(e) => {
              e.stopPropagation();
              if (!isUnavailable) onToggleSelect(word.id);
            }}
            className={`w-4 h-4 rounded flex items-center justify-center transition-colors shrink-0 ${
              isUnavailable
                ? "border border-slate-300 dark:border-slate-700 bg-slate-200/80 dark:bg-slate-800/80 opacity-50 cursor-not-allowed"
                : isSelected
                ? "bg-[#5B8267] text-white border border-[#5B8267] cursor-pointer"
                : "border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-[#5B8267] cursor-pointer"
            }`}
            title={
              isUnavailable
                ? unavailableReason
                : isSelected
                ? "Bỏ chọn từ này"
                : "Chọn từ này để ôn tập"
            }
          >
            {!isUnavailable && isSelected && <Check className="w-3 h-3 stroke-[3]" />}
          </button>
        </div>

        {/* Badge số lần nghe lặp lại (Case 2) + Badge trạng thái hạn ôn góc trên bên phải */}
        <div className="flex items-center gap-1 shrink-0">
          {typeof word.recentEncounterCount === "number" && word.recentEncounterCount > 0 && (
            <span
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/50 whitespace-nowrap shrink-0"
              title={
                word.recentEncounterCount >= 3
                  ? `Đã nghe ${word.recentEncounterCount} lần trong video 7 ngày qua — Hệ thống tự động củng cố/dời lịch ôn SRS`
                  : `Đã nghe ${word.recentEncounterCount} lần trong video 7 ngày qua`
              }
            >
              <span>🎧 {word.recentEncounterCount}x</span>
            </span>
          )}
          {statusBadge}
        </div>
      </div>

      {/* PHẦN 2 - THÂN THẺ NGANG: CHỮ + NGHĨA (TRÁI) VÀ VIDEO (PHẢI) CÙNG 1 HÀNG */}
      <div className="flex items-center justify-between gap-2.5 my-auto">
        {/* Cột Trái: Chữ Nhật to rõ (đã bỏ hẳn Furigana) + Loa phát âm + Nghĩa */}
        <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1">
          <div className="flex items-center gap-1.5">
            <h3
              className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate"
              title={word.word}
            >
              {word.word}
            </h3>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSpeak(e);
              }}
              className="w-5 h-5 rounded-md bg-[#5B8267]/12 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:bg-[#5B8267]/25 dark:text-[#a3c4ad] dark:hover:bg-[#5B8267] dark:hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
              title="Nghe phát âm tiếng Nhật"
            >
              <Volume2 className="w-3 h-3" />
            </button>
          </div>

          <p
            className="text-[11px] sm:text-[11.5px] text-slate-600 dark:text-slate-300 line-clamp-1 leading-snug font-medium"
            title={word.meaning}
          >
            {word.meaning}
          </p>
        </div>

        {/* Cột Phải: Khung Video ngữ cảnh 16:9 nhỏ gọn, bấm trực tiếp để phát video clip */}
        {confirmedNoClips ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-24 sm:w-28 h-14 sm:h-15 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 shrink-0 flex flex-col items-center justify-center text-slate-400 px-1 text-center"
            title="Bạn chưa nghe phân đoạn video nào chứa từ này"
          >
            <Video className="w-3.5 h-3.5 opacity-60" />
            <span className="text-[8.5px] font-medium mt-0.5 leading-tight">Chưa có clip</span>
          </div>
        ) : (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onPreviewVideo?.(word);
          }}
          className="relative w-24 sm:w-28 h-14 sm:h-15 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 shrink-0 group cursor-pointer shadow-2xs hover:border-[#5B8267] transition-all"
          title={word.videoTitle?.trim() ? `Bấm xem video ngữ cảnh: ${lessonInfo.displayTitle}` : "Bấm kiểm tra & xem video ngữ cảnh đã nghe"}
        >
          {word.videoThumbnail ? (
            <img
              src={word.videoThumbnail}
              alt=""
              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-slate-200 dark:bg-slate-800">
              <Video className="w-4 h-4 text-slate-400" />
            </div>
          )}

          {/* Overlay nút Play & Mốc thời gian */}
          <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors flex items-center justify-center">
            <div className="w-6 h-6 rounded-full bg-white/95 dark:bg-slate-900/95 group-hover:bg-[#5B8267] text-slate-800 dark:text-slate-100 group-hover:text-white flex items-center justify-center shadow-xs transition-all group-hover:scale-110">
              <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
            </div>
          </div>

          {hasTimestamp && (
            <div className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-black/75 text-[8.5px] font-mono font-bold text-white tracking-tighter backdrop-blur-2xs">
              {word.timestamp}
            </div>
          )}
        </div>
        )}
      </div>

      {/* PHẦN 3 - HÀNG ĐÁY: Đúng liên tiếp & Sai bên trái + Nút Mở Modal Detail bên phải */}
      <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5 shrink-0">
        <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
          <span
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 whitespace-nowrap shrink-0"
            title={`Số lần làm đúng liên tiếp: ${reps} • Số lần làm sai: ${lapses}`}
          >
            <span>Đúng liên tiếp: {reps}</span>
            <span className="opacity-40">•</span>
            <span>Sai: {lapses}</span>
          </span>
        </div>

        {/* Nút xóa trực tiếp cho thẻ tạm ẩn/ngừng sử dụng + Nút Mở Modal Detail */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isUnavailable && onDeleteWord && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteWord(word);
              }}
              className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 text-[10px] font-bold transition-colors cursor-pointer shrink-0"
              title="Xóa thẻ từ vựng này khỏi sổ tay SRS"
            >
              <Trash2 className="w-3 h-3" />
              <span>Xóa</span>
            </button>
          )}
          <Link
            href={`/srs/detail/${word.id}`}
            onClick={(e) => {
              e.stopPropagation();
              markSrsInternalNavigation();
              onOpenDetail?.(word);
            }}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#5B8267] hover:bg-[#4a6b54] text-white text-[10px] font-bold transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0"
            title="Mở trang chi tiết: Biểu đồ biến thiên độ nhớ SM-2 & Video bài học"
          >
            <Activity className="w-3 h-3" />
            <span>Chi tiết ➔</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export const SrsWordBentoGrid: React.FC<SrsWordBentoGridProps> = ({
  words,
  selectedWordIds,
  onToggleSelect,
  onPreviewVideo,
  onPracticeFlashcard,
  onPracticeQuiz,
  onOpenDetail,
  onDeleteWord,
  sortBy,
  sortOrder,
  onToggleSortOrder,
  sortCycleOrder,
  onToggleCycleSort,
  isDueOnlyTab = false,
  pageSize: propPageSize,
  onPageSizeChange: propOnPageSizeChange,
}) => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [internalPageSize, setInternalPageSize] = useState<number>(() => getCachedSrsPageSize());

  const currentSortBy = sortBy ?? (isDueOnlyTab ? "due" : "saved");
  const currentSortOrder = sortOrder ?? sortCycleOrder ?? (currentSortBy === "due" || currentSortBy === "alphabetical" ? "asc" : "desc");
  const handleToggleSort = onToggleSortOrder ?? onToggleCycleSort;

  const dynamicSortLabel = useMemo(() => {
    switch (currentSortBy) {
      case "due":
        return `Sắp xếp: ${currentSortOrder === "asc" ? "Quá hạn → Tới hạn" : "Tới hạn → Quá hạn"}`;
      case "leech":
        return `Sắp xếp: ${currentSortOrder === "desc" ? "Sai nhiều → Ít" : "Sai ít → Nhiều"}`;
      case "mastered":
        return `Sắp xếp: ${currentSortOrder === "desc" ? "Thành thạo: Cao → Thấp" : "Thành thạo: Thấp → Cao"}`;
      case "alphabetical":
        return `Sắp xếp: ${currentSortOrder === "asc" ? "A → Z" : "Z → A"}`;
      case "saved":
      default:
        return `Sắp xếp: ${currentSortOrder === "desc" ? "Mới nhất → Cũ" : "Cũ → Mới nhất"}`;
    }
  }, [currentSortBy, currentSortOrder]);

  const pageSize = propPageSize ?? internalPageSize;

  const totalPages = Math.max(1, Math.ceil(words.length / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [words.length, totalPages, currentPage]);

  const handlePageSizeChange = (nextSize: number) => {
    setCachedSrsPageSize(nextSize);
    if (propOnPageSizeChange) {
      propOnPageSizeChange(nextSize);
    } else {
      setInternalPageSize(nextSize);
    }
    setCurrentPage(1);
  };

  const pagedWords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return words.slice(start, start + pageSize);
  }, [words, currentPage, pageSize]);

  return (
    <div className="space-y-4 flex-1 flex flex-col justify-between">
      {/* Thanh Điều Khiển & Chú Thích Nhẹ Nhàng */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-3 flex-wrap text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span className="text-slate-400 dark:text-slate-500 font-medium">Màu thẻ:</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>Quá hạn</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>Tới hạn</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
            <span>Chưa tới hạn</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5">
            <label
              htmlFor="srs-words-page-size"
              className="text-[11px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap"
            >
              Hiển thị
            </label>
            <div className="relative">
              <select
                id="srs-words-page-size"
                aria-label="Số từ vựng hiển thị mỗi trang"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="appearance-none cursor-pointer pl-2.5 pr-6 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-[#5B8267] focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 transition-colors shadow-2xs"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleSort}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-[#5B8267] hover:text-[#5B8267] transition-colors cursor-pointer shadow-2xs"
            title="Đảo chiều sắp xếp danh sách"
          >
            <span>{dynamicSortLabel}</span>
            {currentSortOrder === "asc" ? (
              <ArrowDownWideNarrow className="w-3.5 h-3.5 text-[#5B8267]" />
            ) : (
              <ArrowUpNarrowWide className="w-3.5 h-3.5 text-[#5B8267]" />
            )}
          </button>
        </div>
      </div>

      {/* LƯỚI THẺ BENTO 4 CỘT TINH GỌN (MẶC ĐỊNH 8 THẺ / TRANG - MỞ TRANG DETAIL KHI BẤM CHI TIẾT) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {pagedWords.map((word, idx) => (
          <BentoWordCard
            key={word.id}
            word={word}
            index={(currentPage - 1) * pageSize + idx}
            isSelected={selectedWordIds.includes(word.id)}
            onToggleSelect={onToggleSelect}
            onOpenDetail={onOpenDetail || (() => {})}
            onPreviewVideo={onPreviewVideo}
            onPracticeFlashcard={onPracticeFlashcard}
            onPracticeQuiz={onPracticeQuiz}
            onDeleteWord={onDeleteWord}
          />
        ))}
      </div>

      {/* THANH PHÂN TRANG (MẶC ĐỊNH 8 THẺ / TRANG, CÓ THỂ CHỌN HIỂN THỊ NHIỀU HƠN) */}
      {words.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 px-1 text-xs text-slate-500 dark:text-slate-400 mt-auto">
          <span>
            Đang hiển thị{" "}
            <strong className="text-slate-800 dark:text-slate-200">
              {(currentPage - 1) * pageSize + 1} –{" "}
              {Math.min(currentPage * pageSize, words.length)}
            </strong>{" "}
            / {words.length} từ vựng
          </span>

          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Trang trước</span>
              </button>

              <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-800 dark:text-slate-200">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition-colors cursor-pointer"
              >
                <span>Trang sau</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
