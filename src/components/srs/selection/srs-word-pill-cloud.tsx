"use client";

import React, { useState, useMemo, useEffect } from "react";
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
  TrendingUp,
  TrendingDown,
  BookOpen,
  BrainCircuit,
  History,
  ArrowUpRight,
  X,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";
import { buildWordVariationTimeline } from "@/lib/srs-word-history";
import { evaluateWordDueStatus } from "@/lib/srs-mapper";

interface SrsWordPillCloudProps {
  words: SavedSrsWord[];
  selectedWordIds: string[];
  onToggleSelect: (id: string) => void;
  onPreviewVideo?: (word: SavedSrsWord) => void;
  onPracticeFlashcard?: (word: SavedSrsWord) => void;
  onPracticeQuiz?: (word: SavedSrsWord) => void;
  sortCycleOrder: "asc" | "desc";
  onToggleCycleSort: () => void;
}

const PILLS_PER_PAGE = 24;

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

export const SrsWordPillCloud: React.FC<SrsWordPillCloudProps> = ({
  words,
  selectedWordIds,
  onToggleSelect,
  onPreviewVideo,
  onPracticeFlashcard,
  onPracticeQuiz,
  sortCycleOrder,
  onToggleCycleSort,
}) => {
  const [activeDetailId, setActiveDetailId] = useState<string | null>(
    words[0]?.id || null
  );
  const [currentPage, setCurrentPage] = useState<number>(1);

  const totalPages = Math.max(1, Math.ceil(words.length / PILLS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [words.length, totalPages, currentPage]);

  // Nếu từ đang mở chi tiết không còn trong danh sách lọc, giữ nguyên hoặc đóng nếu rỗng
  useEffect(() => {
    if (words.length === 0) {
      setActiveDetailId(null);
    } else if (activeDetailId && !words.some((w) => w.id === activeDetailId)) {
      setActiveDetailId(words[0].id);
    }
  }, [words, activeDetailId]);

  const pagedWords = useMemo(() => {
    const start = (currentPage - 1) * PILLS_PER_PAGE;
    return words.slice(start, start + PILLS_PER_PAGE);
  }, [words, currentPage]);

  const activeWord = useMemo(
    () => words.find((w) => w.id === activeDetailId) || null,
    [words, activeDetailId]
  );

  const activeVariation = useMemo(
    () => (activeWord ? buildWordVariationTimeline(activeWord) : null),
    [activeWord]
  );

  const handleSpeak = (text: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "ja-JP";
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="space-y-4">
      {/* Thanh chú thích cấp độ màu viền & Sắp xếp */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-3 flex-wrap text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span className="text-slate-400 dark:text-slate-500 font-medium">
            Màu viền:
          </span>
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

        <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
          <span className="text-[11px] text-slate-400 hidden md:inline">
            Bấm ô vuông để chọn ôn • Bấm tên từ để xem biến thiên ▾
          </span>
          <button
            type="button"
            onClick={onToggleCycleSort}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-[#5B8267] hover:text-[#5B8267] transition-colors cursor-pointer shadow-2xs"
            title="Đảo chiều sắp xếp theo mức độ khẩn cấp"
          >
            <span>Ưu tiên: {sortCycleOrder === "asc" ? "Gấp ➔ Xa" : "Xa ➔ Gấp"}</span>
            {sortCycleOrder === "asc" ? (
              <ArrowDownWideNarrow className="w-3.5 h-3.5 text-[#5B8267]" />
            ) : (
              <ArrowUpNarrowWide className="w-3.5 h-3.5 text-[#5B8267]" />
            )}
          </button>
        </div>
      </div>

      {/* ĐÁM MÂY VIÊN THUỐC TỪ VỰNG (COMPACT PILL CLOUD) */}
      <div className="flex flex-wrap gap-2.5">
        {pagedWords.map((word) => {
          const isSelected = selectedWordIds.includes(word.id);
          const isInspecting = activeDetailId === word.id;
          const variation = buildWordVariationTimeline(word);
          const retention = word.sm2State?.retentionScore ?? 20;
          const easeFactor = word.sm2State?.easeFactor ?? 2.5;
          const hasLapsed =
            word.tags?.includes("Cần củng cố") || easeFactor <= 1.3;

          // Xác định màu viền của viên thuốc theo cấp độ khẩn cấp (Quá hạn -> Tới hạn -> Chưa tới hạn)
          const dueEval = evaluateWordDueStatus(word);
          let pillBorderClass =
            "border-indigo-200/90 dark:border-indigo-800/70 bg-white dark:bg-slate-900 hover:border-indigo-400";
          let dotColorClass = "bg-indigo-500";

          if (dueEval.isOverdue || hasLapsed) {
            pillBorderClass =
              "border-rose-300 dark:border-rose-800/80 bg-rose-50/30 dark:bg-rose-950/20 hover:border-rose-400";
            dotColorClass = "bg-rose-500";
          } else if (dueEval.isDueToday) {
            pillBorderClass =
              "border-amber-300 dark:border-amber-800/80 bg-amber-50/30 dark:bg-amber-950/20 hover:border-amber-400";
            dotColorClass = "bg-amber-500";
          } else {
            pillBorderClass =
              "border-indigo-200/90 dark:border-indigo-800/70 bg-white dark:bg-slate-900 hover:border-indigo-400";
            dotColorClass = "bg-indigo-500";
          }

          return (
            <div
              key={word.id}
              onClick={() =>
                setActiveDetailId((prev) => (prev === word.id ? null : word.id))
              }
              className={`group inline-flex items-center gap-2 px-3 py-2 rounded-2xl border-2 transition-all duration-150 cursor-pointer select-none ${pillBorderClass} ${
                isInspecting
                  ? "!border-[#5B8267] dark:!border-emerald-500 shadow-md -translate-y-0.5"
                  : "shadow-2xs hover:shadow-xs"
              }`}
              title={`${word.word} (${word.reading}) — ${word.meaning}\nBấm để xem Chi tiết & Lịch sử biến thiên`}
            >
              {/* Ô Checkbox chọn từ để ôn tập (Tách biệt sự kiện click với mở Details) */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSelect(word.id);
                }}
                className={`w-4 h-4 rounded-md flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-[#5B8267] text-white border border-[#5B8267]"
                    : "border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-[#5B8267]"
                }`}
                title={
                  isSelected
                    ? "Bỏ chọn khỏi danh sách ôn"
                    : "Tích chọn từ này để ôn Flashcard / làm Quiz"
                }
              >
                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
              </button>

              {/* Chấm tròn trạng thái + Chữ Nhật + Nghĩa ngắn */}
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`w-2 h-2 rounded-full shrink-0 ${dotColorClass}`} />
                <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-tight">
                  {word.word}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[115px] truncate hidden sm:inline">
                  {word.meaning}
                </span>
              </div>

              {/* Nhãn % Độ nhớ & Mức biến thiên ngay trên viên thuốc */}
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg text-[10px] font-mono font-bold shrink-0 ${
                  variation.latestDelta > 0
                    ? "bg-emerald-100/80 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300"
                    : variation.latestDelta < 0
                    ? "bg-rose-100/80 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <span>{retention}%</span>
                {variation.latestDelta > 0 && (
                  <span>▲+{variation.latestDelta}%</span>
                )}
                {variation.latestDelta < 0 && (
                  <span>▼{variation.latestDelta}%</span>
                )}
              </span>

              {/* Mũi tên báo hiệu mở hộp Spotlight */}
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${
                  isInspecting ? "rotate-180 text-[#5B8267]" : "group-hover:text-slate-600"
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Thanh phân trang gọn gàng nếu tổng số từ > 24 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-1 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Đang hiện{" "}
            <strong className="text-slate-800 dark:text-slate-200">
              {(currentPage - 1) * PILLS_PER_PAGE + 1}–
              {Math.min(currentPage * PILLS_PER_PAGE, words.length)}
            </strong>{" "}
            / {words.length} từ
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-700 dark:text-slate-200">
              Trang {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* HỘP SPOTLIGHT DETAILS & LỊCH SỬ BIẾN THIÊN (XỔ XUỐNG BÊN DƯỚI ĐÁM MÂY VIÊN THUỐC) */}
      {activeWord && activeVariation ? (
        (() => {
          const reps = activeWord.sm2State?.repetitions ?? 0;
          const intervalDays =
            activeWord.sm2State?.intervalDays ?? (reps >= 3 ? 6 : 1);
          const easeFactor = activeWord.sm2State?.easeFactor ?? 2.5;
          const retentionScore = activeWord.sm2State?.retentionScore ?? 20;
          const lessonInfo = formatVideoLessonTitle(activeWord.videoTitle);
          const firstClip = activeWord.videoClips?.[0];
          const isWordSelected = selectedWordIds.includes(activeWord.id);
          const hasDistinctReading = Boolean(
            activeWord.reading &&
              activeWord.reading.trim() !== "" &&
              activeWord.reading.trim() !== activeWord.word.trim()
          );

          return (
            <div className="rounded-3xl border-2 border-[#5B8267]/40 dark:border-emerald-500/40 bg-slate-50/80 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
              {/* Thanh Header của Hộp Spotlight */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80 dark:border-slate-800">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={(e) => handleSpeak(activeWord.word, e)}
                    className="w-10 h-10 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white flex items-center justify-center shadow-sm shadow-[#5B8267]/25 transition-transform active:scale-95 cursor-pointer shrink-0"
                    title="Nghe phát âm tiếng Nhật"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                        {activeWord.word}
                      </h3>
                      {hasDistinctReading && (
                        <span className="px-2 py-0.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          [{activeWord.reading}]
                        </span>
                      )}

                      {/* Badge trạng thái hạn ôn */}
                      {(() => {
                        const dueEval = evaluateWordDueStatus(activeWord);
                        if (dueEval.isOverdue) {
                          return (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                              <AlertTriangle className="w-3 h-3 text-rose-500" />
                              <span>{dueEval.dueText}</span>
                            </span>
                          );
                        }
                        if (dueEval.isDueToday) {
                          return (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                              <Flame className="w-3 h-3 fill-amber-500 text-amber-500" />
                              <span>Tới hạn</span>
                            </span>
                          );
                        }
                        return (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            <Clock className="w-3 h-3 text-indigo-500" />
                            <span>{dueEval.dueText}</span>
                          </span>
                        );
                      })()}
                    </div>

                    <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Nghĩa: <span className="font-bold text-slate-900 dark:text-white">{activeWord.meaning}</span>
                    </p>
                  </div>
                </div>

                {/* Cụm nút thao tác nhanh trên góc phải của Spotlight */}
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleSelect(activeWord.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      isWordSelected
                        ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border-[#5B8267]"
                        : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]"
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isWordSelected ? "Đã chọn ôn" : "Chọn từ này"}</span>
                  </button>

                  {onPracticeFlashcard && (
                    <button
                      type="button"
                      onClick={() => onPracticeFlashcard(activeWord)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Ôn Flashcard</span>
                    </button>
                  )}

                  {onPracticeQuiz && (
                    <button
                      type="button"
                      onClick={() => onPracticeQuiz(activeWord)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                    >
                      <BrainCircuit className="w-3.5 h-3.5" />
                      <span>Làm Quiz</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveDetailId(null)}
                    className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 border border-slate-200 dark:border-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                    title="Thu gọn hộp chi tiết"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* NỘI DUNG 2 CỘT: TRÁI (Thông số SM-2 & Video ngữ cảnh) | PHẢI (Lịch sử biến thiên & Truy vết) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Cột Trái (5/12) */}
                <div className="lg:col-span-5 flex flex-col justify-between space-y-3">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>Thông số SM-2 &amp; Ngữ cảnh Video</span>
                      </h4>
                      <span className="text-[11px] font-mono text-slate-400">
                        EF: {easeFactor.toFixed(2)}
                      </span>
                    </div>

                    {/* 3 ô chỉ số SM-2 */}
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                        <span className="text-[10px] font-semibold text-slate-400 block">
                          Độ nhớ hiện tại
                        </span>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <span className="text-sm sm:text-base font-black font-mono text-slate-900 dark:text-white">
                            {retentionScore}%
                          </span>
                          {activeVariation.latestDelta !== 0 && (
                            <span
                              className={`text-[10.5px] font-bold inline-flex items-center ${
                                activeVariation.latestDelta > 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-600 dark:text-rose-400"
                              }`}
                            >
                              {activeVariation.latestDelta > 0 ? (
                                <>
                                  <TrendingUp className="w-3 h-3 mr-0.5" />+
                                  {activeVariation.latestDelta}%
                                </>
                              ) : (
                                <>
                                  <TrendingDown className="w-3 h-3 mr-0.5" />
                                  {activeVariation.latestDelta}%
                                </>
                              )}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                        <span className="text-[10px] font-semibold text-slate-400 block">
                          Tiến độ nhớ
                        </span>
                        <span className="text-sm sm:text-base font-black font-mono text-slate-900 dark:text-white mt-0.5 block">
                          {reps}/3 lần
                        </span>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                        <span className="text-[10px] font-semibold text-slate-400 block">
                          Chu kỳ lặp lại
                        </span>
                        <span className="text-sm sm:text-base font-black font-mono text-[#5B8267] dark:text-emerald-400 mt-0.5 block">
                          {intervalDays} ngày
                        </span>
                      </div>
                    </div>

                    {/* Khung Video ngữ cảnh + Câu thoại gốc */}
                    <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative w-12 h-8 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                            {activeWord.videoThumbnail ? (
                              <img
                                src={activeWord.videoThumbnail}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Video className="w-4 h-4 text-slate-400 m-auto" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                              {Array.isArray(activeWord.videoClips) && activeWord.videoClips.length === 0
                                ? "Chưa có clip đã nghe"
                                : activeWord.videoTitle?.trim()
                                ? lessonInfo.displayTitle
                                : "Video ngữ cảnh đã nghe"}
                            </p>
                            {activeWord.timestamp?.trim() && (
                              <p className="text-[10.5px] font-mono text-amber-600 dark:text-amber-400">
                                Mốc xuất hiện: {activeWord.timestamp}
                              </p>
                            )}
                          </div>
                        </div>

                        {!(Array.isArray(activeWord.videoClips) && activeWord.videoClips.length === 0) && (
                          <button
                            type="button"
                            onClick={() => onPreviewVideo?.(activeWord)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#5B8267]/12 hover:bg-[#5B8267] text-[#5B8267] hover:text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Xem clip</span>
                          </button>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                          {firstClip?.subtitleJp || `「${activeWord.word}」`}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {firstClip?.sentenceVi || activeWord.meaning}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cột Phải (7/12): Lịch sử biến thiên độ nhớ & Truy vết tác động */}
                <div className="lg:col-span-7 flex flex-col space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>
                        Lịch sử biến thiên của từ ({activeVariation.events.length} mốc)
                      </span>
                    </h4>
                    <span className="text-[11px] text-slate-400">
                      Tăng/giảm do đâu • Truy vết phiên học
                    </span>
                  </div>

                  <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
                    {activeVariation.events.map((ev) => {
                      const isQuiz = ev.source === "quiz";
                      const isFlashcard = ev.source === "flashcard";
                      const isSaved = ev.source === "saved";

                      return (
                        <div
                          key={ev.id}
                          className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                isSaved
                                  ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400"
                                  : ev.isPositive
                                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                                  : "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400"
                              }`}
                            >
                              {isQuiz ? (
                                <BrainCircuit className="w-4 h-4" />
                              ) : isFlashcard ? (
                                <BookOpen className="w-4 h-4" />
                              ) : (
                                <Video className="w-4 h-4" />
                              )}
                            </div>

                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-slate-900 dark:text-white">
                                  {ev.actionLabel}
                                </span>
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                  {isQuiz
                                    ? "Bài Quiz"
                                    : isFlashcard
                                    ? "Flashcard"
                                    : "Video gốc"}
                                </span>
                                <span className="text-[10.5px] font-mono text-slate-400">
                                  • {formatHistoryDate(ev.timestamp)}
                                </span>
                              </div>

                              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                                {ev.detailNote}
                              </p>
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0 pl-10 sm:pl-0">
                            {isSaved ? (
                              <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                Khởi tạo {ev.newRetention}%
                              </span>
                            ) : ev.deltaRetention >= 0 ? (
                              <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                ▲ +{ev.deltaRetention}% ({ev.prevRetention}% ➔ {ev.newRetention}%)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-mono font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
                                ▼ {ev.deltaRetention}% ({ev.prevRetention}% ➔ {ev.newRetention}%)
                              </span>
                            )}

                            {isQuiz && onPracticeQuiz ? (
                              <button
                                type="button"
                                onClick={() => onPracticeQuiz(activeWord)}
                                className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                <span>Truy vết / Làm lại Quiz</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            ) : isFlashcard && onPracticeFlashcard ? (
                              <button
                                type="button"
                                onClick={() => onPracticeFlashcard(activeWord)}
                                className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                <span>Mở lại Flashcard</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            ) : !(Array.isArray(activeWord.videoClips) && activeWord.videoClips.length === 0) ? (
                              <button
                                type="button"
                                onClick={() => onPreviewVideo?.(activeWord)}
                                className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                              >
                                <span>Xem video gốc</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })()
      ) : (
        <div className="p-3.5 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
          👆 Bấm vào một viên thuốc từ vựng bất kỳ ở trên để mở xem <strong>Chi tiết SM-2 &amp; Lịch sử biến thiên</strong> của từ đó.
        </div>
      )}
    </div>
  );
};
