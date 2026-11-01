"use client";

import React from "react";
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
  Archive,
  ArchiveRestore,
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";

interface SrsWordListRowProps {
  word: SavedSrsWord;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onPreviewVideo?: (word: SavedSrsWord) => void;
  onSuspend?: (word: SavedSrsWord) => void;
  onResume?: (word: SavedSrsWord) => void;
  isArchived?: boolean;
  index: number;
}

export const SrsWordListRow: React.FC<SrsWordListRowProps> = ({
  word,
  isSelected,
  onToggleSelect,
  onPreviewVideo,
  onSuspend,
  onResume,
  isArchived,
  index,
}) => {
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

  const hasDistinctReading = Boolean(
    word.reading &&
      word.reading.trim() !== "" &&
      word.reading.trim() !== word.word.trim()
  );

  const lessonInfo = formatVideoLessonTitle(word.videoTitle);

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

  return (
    <div
      onClick={() => onToggleSelect(word.id)}
      className={`group grid grid-cols-12 gap-3 sm:gap-4 items-center px-4 py-3 sm:py-3.5 rounded-xl border transition-all duration-200 cursor-pointer text-left select-none ${
        isSelected
          ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/15 shadow-2xs"
          : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
      }`}
    >
      {/* Cột 1 (Trái - 4/12 trên desktop, 8/12 trên mobile): Checkbox + STT + Từ vựng */}
      <div className="col-span-8 lg:col-span-4 flex items-center gap-3.5 min-w-0">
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

        {/* Index */}
        <span className="text-xs font-mono font-semibold text-slate-400 shrink-0 w-5 hidden sm:inline">
          {String(index + 1).padStart(2, "0")}
        </span>

        {/* Word info */}
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">
              {word.word}
            </h3>
            {hasDistinctReading && (
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.5 rounded">
                [{word.reading}]
              </span>
            )}

            {/* Lịch sử ôn tập trên mobile (trên desktop đã chuyển thành 1 cột riêng) */}
            <span
              className={`lg:hidden inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                word.dueStatus === "overdue"
                  ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800"
                  : word.dueStatus === "due_today" || word.isDue || intervalDays <= 1
                  ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800"
                  : word.dueStatus === "solidified"
                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700"
              }`}
            >
              <RotateCcw
                className={`w-2.5 h-2.5 shrink-0 ${
                  word.dueStatus === "overdue"
                    ? "text-rose-600 dark:text-rose-400"
                    : word.dueStatus === "due_today" || word.isDue || intervalDays <= 1
                    ? "text-amber-600 dark:text-amber-400"
                    : word.dueStatus === "solidified"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-[#5B8267]"
                }`}
              />
              <span>
                {word.dueStatus === "overdue"
                  ? "Quá hạn"
                  : word.dueStatus === "due_today" || word.isDue
                  ? "Hôm nay"
                  : `${intervalDays}d`}
              </span>
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
            {word.meaning}
          </p>
        </div>
      </div>

      {/* Cột 2 (Giữa - 3/12): Nguồn trích dẫn Video -> Căn trái thẳng hàng, hiển thị rõ ràng tiếng Việt */}
      <div className="hidden lg:flex lg:col-span-3 items-center justify-start pl-3 min-w-0 text-[11px] text-slate-500 dark:text-slate-400">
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
            {/* Play icon overlay on hover */}
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/clip:opacity-100 transition-opacity">
              <Play className="w-3.5 h-3.5 text-white fill-white" />
            </div>
          </div>
          <div className="truncate min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-semibold text-slate-800 dark:text-slate-100 group-hover/clip:text-[#5B8267] transition-colors">
                {lessonInfo.displayTitle}
              </span>
              {lessonInfo.jpLesson && (
                <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0 border border-slate-200 dark:border-slate-700">
                  {lessonInfo.jpLesson}
                </span>
              )}
              {((word.videoCount && word.videoCount > 1) || (word.videoClips && word.videoClips.length > 1)) && (
                <span className="px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 shrink-0">
                  +{ (word.videoCount || word.videoClips?.length || 1) - 1 } clip
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="font-mono text-[10px] text-slate-400">
                ({word.timestamp})
              </span>
              <span className="text-[9.5px] font-semibold text-[#5B8267] dark:text-emerald-400 group-hover/clip:underline flex items-center gap-0.5">
                <Play className="w-2.5 h-2.5 fill-current" />
                Xem clip
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Cột 3 (Chu kỳ ôn - 2/12): Số lần ôn & Khoảng cách ngày -> Cột riêng biệt, căn giữa, màu sắc trực quan (Quá hạn đỏ, gần tới vàng) */}
      <div className="hidden lg:flex lg:col-span-2 flex-col items-center justify-center text-center min-w-0">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shadow-2xs transition-colors ${
            word.dueStatus === "overdue"
              ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/60"
              : word.dueStatus === "due_today" || word.isDue || intervalDays <= 1
              ? "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-400 border-amber-200 dark:border-amber-900/60"
              : word.dueStatus === "solidified"
              ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60"
              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700"
          }`}
        >
          <RotateCcw
            className={`w-3 h-3 ${
              word.dueStatus === "overdue"
                ? "text-rose-600 dark:text-rose-400"
                : word.dueStatus === "due_today" || word.isDue || intervalDays <= 1
                ? "text-amber-600 dark:text-amber-400"
                : word.dueStatus === "solidified"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-[#5B8267]"
            }`}
          />
          <span>
            {reps === 0
              ? "Chưa ôn"
              : reps < 3
              ? `Đang học (${reps}/3)`
              : `Ôn tập (${intervalDays} ngày)`}
          </span>
        </span>

        {/* Subtext với màu sắc trực quan: Quá hạn đỏ, Gần tới vàng, Còn nhiều ngày xám/xanh */}
        <span
          className={`text-[10px] font-semibold mt-1 flex items-center gap-1 ${
            word.dueStatus === "overdue"
              ? "text-rose-600 dark:text-rose-400 font-bold"
              : word.dueStatus === "due_today" || word.isDue
              ? "text-amber-600 dark:text-amber-400 font-bold"
              : intervalDays <= 1
              ? "text-amber-600 dark:text-amber-400"
              : word.dueStatus === "solidified"
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-slate-400 dark:text-slate-500 font-medium"
          }`}
        >
          {word.dueStatus === "overdue"
            ? "Đã quá hạn ôn tập"
            : word.dueStatus === "due_today" || word.isDue
            ? "Đến hạn hôm nay"
            : reps === 0
            ? "Từ mới nạp từ video"
            : reps < 3
            ? `Cần thêm ${3 - reps} lần đúng để lên Ôn tập`
            : `Kế tiếp sau ${intervalDays} ngày`}
        </span>
      </div>

      {/* Cột 4 (Trạng thái - 2/12): Trạng thái ôn tập -> Cột riêng biệt, căn giữa */}
      <div className="col-span-3 lg:col-span-2 flex items-center justify-end lg:justify-center shrink-0">
        {word.dueStatus === "overdue" && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 shadow-2xs">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            <span className="hidden sm:inline">{word.dueText}</span>
            <span className="sm:hidden">Quá hạn</span>
          </span>
        )}
        {word.dueStatus === "due_today" && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 shadow-2xs">
            <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span className="hidden sm:inline">{word.dueText}</span>
            <span className="sm:hidden">Đến hạn</span>
          </span>
        )}
        {word.dueStatus === "learning" && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700">
            <Clock className="w-3.5 h-3.5" />
            <span>{word.dueText}</span>
          </span>
        )}
        {word.dueStatus === "solidified" && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{word.dueText}</span>
          </span>
        )}
      </div>

      {/* Cột 5 (Thao tác nhanh & Phát âm - 1/12): Nút Lưu trữ/Khôi phục & Chiếc loa */}
      <div className="col-span-1 flex items-center justify-end gap-1.5 shrink-0">
        {isArchived || word.status === "Suspended" ? (
          onResume && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onResume(word);
              }}
              className="w-8 h-8 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0 shadow-2xs"
              title="Khôi phục từ vựng về lại lộ trình học tập"
            >
              <ArchiveRestore className="w-3.5 h-3.5" />
            </button>
          )
        ) : (
          onSuspend && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSuspend(word);
              }}
              className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0 shadow-2xs"
              title="Lưu trữ / Tạm hoãn từ vựng (không xuất hiện trong bài Quiz)"
            >
              <Archive className="w-3.5 h-3.5" />
            </button>
          )
        )}

        <button
          type="button"
          onClick={handleSpeak}
          className="w-8 h-8 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs shadow-[#5B8267]/25 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0"
          title="Bấm để nghe phát âm tiếng Nhật chuẩn"
        >
          <Volume2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

