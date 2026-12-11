"use client";

import React, { useState, useMemo } from "react";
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
  RotateCcw,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  BookOpen,
  BrainCircuit,
  History,
  ArrowUpRight,
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";
import { buildWordVariationTimeline } from "@/lib/srs-word-history";
import { evaluateWordDueStatus } from "@/lib/srs-mapper";

interface SrsWordListRowProps {
  word: SavedSrsWord;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onPreviewVideo?: (word: SavedSrsWord) => void;
  onPracticeFlashcard?: (word: SavedSrsWord) => void;
  onPracticeQuiz?: (word: SavedSrsWord) => void;
  index: number;
}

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

export const SrsWordListRow: React.FC<SrsWordListRowProps> = ({
  word,
  isSelected,
  onToggleSelect,
  onPreviewVideo,
  onPracticeFlashcard,
  onPracticeQuiz,
  index,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const reps =
    typeof word.sm2State?.repetitions === "number"
      ? word.sm2State.repetitions
      : 0;
  const intervalDays =
    typeof word.sm2State?.intervalDays === "number"
      ? word.sm2State.intervalDays
      : reps >= 3
      ? 6
      : 1;
  const easeFactor = word.sm2State?.easeFactor ?? 2.5;
  const retentionScore = word.sm2State?.retentionScore ?? 20;
  const hasLapsed =
    word.tags?.includes("Cần củng cố") || easeFactor <= 1.3;

  const hasDistinctReading = Boolean(
    word.reading &&
      word.reading.trim() !== "" &&
      word.reading.trim() !== word.word.trim()
  );

  const lessonInfo = formatVideoLessonTitle(word.videoTitle);
  const firstClip = word.videoClips?.[0];
  const confirmedNoClips =
    Array.isArray(word.videoClips) && word.videoClips.length === 0;
  const hasTimestamp = Boolean(word.timestamp && word.timestamp.trim());
  const displayVideoTitle = word.videoTitle?.trim()
    ? lessonInfo.displayTitle
    : "Xem clip đã nghe";

  // Xây dựng dữ liệu biến thiên & lịch sử cho từ này
  const variation = useMemo(() => buildWordVariationTimeline(word), [word]);

  const handleSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(word.word);
      utterance.lang = "ja-JP";
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExpanded((prev) => !prev);
  };

  return (
    <div
      className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
        isExpanded
          ? "border-[#5B8267]/70 dark:border-emerald-500/50 bg-white dark:bg-slate-900 shadow-md"
          : isSelected
          ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/15 shadow-2xs"
          : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
      }`}
    >
      {/* HÀNG CHÍNH (4 CỘT TINH GỌN) */}
      <div
        onClick={() => onToggleSelect(word.id)}
        className="group grid grid-cols-12 gap-3 sm:gap-4 items-center px-4 py-3 sm:py-3.5 cursor-pointer text-left select-none"
      >
        {/* Cột 1 (4/12 trên desktop, 7/12 trên mobile): Checkbox + STT + Từ vựng + Furigana + Loa phát âm + Nghĩa */}
        <div className="col-span-7 lg:col-span-4 flex items-center gap-3 min-w-0">
          {/* Checkbox */}
          <div
            className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors shrink-0 ${
              isSelected
                ? "bg-[#5B8267] text-white"
                : "border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 group-hover:border-[#5B8267]"
            }`}
          >
            {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </div>

          {/* STT */}
          <span className="text-xs font-mono font-semibold text-slate-400 shrink-0 w-5 hidden sm:inline">
            {String(index + 1).padStart(2, "0")}
          </span>

          {/* Thông tin Từ vựng + Nút Loa đặt ngay cạnh chữ */}
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">
                {word.word}
              </h3>
              {hasDistinctReading && (
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.5 rounded">
                  [{word.reading}]
                </span>
              )}
              <button
                type="button"
                onClick={handleSpeak}
                className="w-6 h-6 rounded-lg bg-[#5B8267]/12 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:bg-emerald-500/20 dark:text-emerald-400 dark:hover:bg-emerald-600 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                title="Nghe phát âm tiếng Nhật"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
              {word.meaning}
            </p>

            {/* Nút xem nhanh clip trên mobile */}
            {!confirmedNoClips && (
              <div className="lg:hidden flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPreviewVideo?.(word);
                  }}
                  className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>{hasTimestamp ? `Xem clip (${word.timestamp})` : "Xem clip đã nghe"}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Cột 2 (3/12): Nguồn trích dẫn Video */}
        <div className="hidden lg:flex lg:col-span-3 items-center justify-start pl-2 min-w-0 text-[11px] text-slate-500 dark:text-slate-400">
          {confirmedNoClips ? (
            <div className="flex items-center gap-2 px-2 py-1.5 text-slate-400 dark:text-slate-500 italic">
              <Video className="w-4 h-4 shrink-0 opacity-60" />
              <span>Chưa có clip đã nghe</span>
            </div>
          ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPreviewVideo?.(word);
            }}
            className="group/clip flex items-center gap-2.5 w-full p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
            title="Bấm để xem nhanh trích đoạn video chứa từ này"
          >
            <div className="relative w-11 h-8 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700 shadow-2xs group-hover/clip:ring-2 group-hover/clip:ring-[#5B8267]/50">
              {word.videoThumbnail ? (
                <img
                  src={word.videoThumbnail}
                  alt=""
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = "none";
                  }}
                />
              ) : (
                <Video className="w-4 h-4 text-slate-400" />
              )}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/clip:opacity-100 transition-opacity">
                <Play className="w-3.5 h-3.5 text-white fill-white" />
              </div>
            </div>
            <div className="truncate min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-semibold text-slate-800 dark:text-slate-100 group-hover/clip:text-[#5B8267] transition-colors">
                  {displayVideoTitle}
                </span>
                {((word.videoCount && word.videoCount > 1) ||
                  (word.videoClips && word.videoClips.length > 1)) && (
                  <span className="px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 shrink-0">
                    +{(word.videoCount || word.videoClips?.length || 1) - 1} clip
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 mt-0.5">
                {hasTimestamp && (
                  <span className="font-mono text-[10px] text-slate-400">
                    ({word.timestamp})
                  </span>
                )}
                <span className="text-[9.5px] font-semibold text-[#5B8267] dark:text-emerald-400 group-hover/clip:underline flex items-center gap-0.5">
                  <Play className="w-2.5 h-2.5 fill-current" />
                  Xem clip
                </span>
              </div>
            </div>
          </button>
          )}
        </div>

        {/* Cột 3 (2/12): Tiến độ & Hạn ôn (Gộp Chu kỳ + Trạng thái không trùng lặp) */}
        <div className="hidden lg:flex lg:col-span-2 flex-col items-center justify-center text-center min-w-0">
          {(() => {
            const dueEval = evaluateWordDueStatus(word);
            if (dueEval.isOverdue) {
              return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 shadow-2xs">
                  <AlertTriangle className="w-3 h-3 text-rose-500 shrink-0" />
                  <span>{dueEval.dueText}</span>
                </span>
              );
            }
            if (dueEval.isDueToday) {
              return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 shadow-2xs">
                  <Flame className="w-3 h-3 fill-amber-500 text-amber-500 shrink-0" />
                  <span>Tới hạn</span>
                </span>
              );
            }
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 shadow-2xs">
                <Clock className="w-3 h-3 text-indigo-500 shrink-0" />
                <span>{dueEval.dueText}</span>
              </span>
            );
          })()}

          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
            Chu kỳ {intervalDays} ngày
          </span>
        </div>

        {/* Cột 4 (3/12 trên desktop, 5/12 trên mobile): Biến thiên độ nhớ & Nút mở Details */}
        <div className="col-span-5 lg:col-span-3 flex items-center justify-end lg:justify-between gap-2 pl-1">
          {/* Cụm chỉ số Độ nhớ + Biến thiên % */}
          <div className="flex flex-col items-end lg:items-start min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap justify-end lg:justify-start">
              <span className="text-xs font-mono font-black text-slate-800 dark:text-slate-100">
                {retentionScore}%
              </span>

              {variation.latestDelta > 0 ? (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                  <TrendingUp className="w-2.5 h-2.5" />
                  <span>+{variation.latestDelta}%</span>
                </span>
              ) : variation.latestDelta < 0 ? (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60">
                  <TrendingDown className="w-2.5 h-2.5" />
                  <span>{variation.latestDelta}%</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                  <span>Mới lưu</span>
                </span>
              )}
            </div>

            <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate hidden sm:inline mt-0.5">
              {variation.latestDelta !== 0
                ? `Nguồn: ${variation.latestReasonShort}`
                : "Chưa phát sinh bài ôn"}
            </span>
          </div>

          {/* Nút bật/tắt Details & Lịch sử biến thiên ngay dưới dòng */}
          <button
            type="button"
            onClick={handleToggleExpand}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
              isExpanded
                ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
            }`}
            title="Xem chi tiết thông số SM-2 và lịch sử biến thiên của từ vựng này"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isExpanded ? "Thu gọn" : "Chi tiết"}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                isExpanded ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* PHẦN 2 (PHƯƠNG ÁN 1): KHUNG MỞ RỘNG DETAILS & LỊCH SỬ BIẾN THIÊN NGAY DƯỚI DÒNG */}
      {isExpanded && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 px-4 py-4 sm:px-6 sm:py-5 animate-in fade-in slide-in-from-top-1 duration-200"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* CỘT TRÁI (5/12): Thông số SM-2 chi tiết & Ngữ cảnh câu thoại gốc */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-3.5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Thông số ghi nhớ SM-2 &amp; Ngữ cảnh</span>
                  </h4>
                  <span className="text-[11px] font-mono text-slate-400">
                    EF: {easeFactor.toFixed(2)}
                  </span>
                </div>

                {/* Lưới 3 ô chỉ số tóm tắt */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] font-semibold text-slate-400 block">
                      Độ nhớ hiện tại
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-sm font-black font-mono text-slate-900 dark:text-white">
                        {retentionScore}%
                      </span>
                      {variation.latestDelta !== 0 && (
                        <span
                          className={`text-[10px] font-bold ${
                            variation.latestDelta > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {variation.latestDelta > 0
                            ? `+${variation.latestDelta}%`
                            : `${variation.latestDelta}%`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] font-semibold text-slate-400 block">
                      Số lần nhớ đúng
                    </span>
                    <span className="text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5 block">
                      {reps}/3 lần
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[10px] font-semibold text-slate-400 block">
                      Chu kỳ lặp lại
                    </span>
                    <span className="text-sm font-black font-mono text-[#5B8267] dark:text-emerald-400 mt-0.5 block">
                      {intervalDays} ngày
                    </span>
                  </div>
                </div>

                {/* Hộp câu thoại ngữ cảnh gốc trong Video */}
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-400 font-semibold">
                    <span className="truncate">{lessonInfo.displayTitle}</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400 shrink-0">
                      Mốc {word.timestamp}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                    {firstClip?.subtitleJp || `「${word.word}」`}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {firstClip?.sentenceVi || word.meaning}
                  </p>
                </div>
              </div>

              {/* Cụm nút hành động nhanh cho riêng từ này */}
              <div className="flex items-center gap-2 flex-wrap pt-1">
                {!confirmedNoClips && (
                  <button
                    type="button"
                    onClick={() => onPreviewVideo?.(word)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-[#5B8267] fill-current" />
                    <span>{hasTimestamp ? `Xem clip (${word.timestamp})` : "Xem clip đã nghe"}</span>
                  </button>
                )}

                {onPracticeFlashcard && (
                  <button
                    type="button"
                    onClick={() => onPracticeFlashcard(word)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Ôn Flashcard từ này</span>
                  </button>
                )}

                {onPracticeQuiz && (
                  <button
                    type="button"
                    onClick={() => onPracticeQuiz(word)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                  >
                    <BrainCircuit className="w-3.5 h-3.5" />
                    <span>Làm Quiz từ này</span>
                  </button>
                )}
              </div>
            </div>

            {/* CỘT PHẢI (7/12): Lịch sử biến thiên độ nhớ & Truy vết bài làm (Timeline) */}
            <div className="lg:col-span-7 flex flex-col space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>Lịch sử biến thiên &amp; Nguồn tác động ({variation.events.length} mốc)</span>
                </h4>
                <span className="text-[11px] text-slate-400">
                  Mới nhất ➔ Cũ nhất
                </span>
              </div>

              <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
                {variation.events.map((ev) => {
                  const isQuiz = ev.source === "quiz";
                  const isFlashcard = ev.source === "flashcard";
                  const isSaved = ev.source === "saved";

                  return (
                    <div
                      key={ev.id}
                      className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        {/* Icon nguồn tác động */}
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

                      {/* Cột phải của Mốc: Badge % Biến thiên + Nút truy vết */}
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

                        {/* Nút truy vết nguồn đã tác động */}
                        {isQuiz && onPracticeQuiz ? (
                          <button
                            type="button"
                            onClick={() => onPracticeQuiz(word)}
                            className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            <span>Truy vết / Làm lại Quiz</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        ) : isFlashcard && onPracticeFlashcard ? (
                          <button
                            type="button"
                            onClick={() => onPracticeFlashcard(word)}
                            className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            <span>Mở lại Flashcard</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        ) : !confirmedNoClips ? (
                          <button
                            type="button"
                            onClick={() => onPreviewVideo?.(word)}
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
      )}
    </div>
  );
};
