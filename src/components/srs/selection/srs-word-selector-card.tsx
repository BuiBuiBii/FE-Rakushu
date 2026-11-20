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
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";
import { evaluateWordDueStatus } from "@/lib/srs-mapper";

interface SrsWordSelectorCardProps {
  word: SavedSrsWord;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
}

export const SrsWordSelectorCard: React.FC<SrsWordSelectorCardProps> = ({
  word,
  isSelected,
  onToggleSelect,
}) => {
  const hasDistinctReading = Boolean(
    word.reading &&
      word.reading.trim() !== "" &&
      word.reading.trim() !== word.word.trim()
  );
  const lessonInfo = formatVideoLessonTitle(word.videoTitle);

  // Speech synthesis audio playback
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
      className={`group relative p-4 rounded-2xl border transition-all duration-200 cursor-pointer text-left select-none ${
        isSelected
          ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/15 shadow-sm ring-1 ring-[#5B8267]"
          : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs"
      }`}
    >
      {/* Top Row: Checkbox, Origin Badge, Due Badge */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2.5">
          {/* Custom Checkbox */}
          <div
            className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors shrink-0 ${
              isSelected
                ? "bg-[#5B8267] text-white"
                : "border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 group-hover:border-[#5B8267]"
            }`}
          >
            {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </div>

          {/* Origin Badge */}
          {word.savedOrigin === "ai_qa" ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/50">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>AI Q&A</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
              <Video className="w-3 h-3 text-slate-500" />
              <span>Video Clip</span>
            </span>
          )}

          {typeof word.recentEncounterCount === "number" && word.recentEncounterCount > 0 && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60"
              title={
                word.recentEncounterCount >= 3
                  ? `Đã nghe ${word.recentEncounterCount} lần trong video 7 ngày qua — Hệ thống tự động củng cố/dời lịch ôn SRS`
                  : `Đã nghe ${word.recentEncounterCount} lần trong video 7 ngày qua`
              }
            >
              <span>🎧 Nghe {word.recentEncounterCount}x</span>
            </span>
          )}
        </div>

        {/* Due Status Pill */}
        {(() => {
          const dueEval = evaluateWordDueStatus(word);
          if (dueEval.isOverdue) {
            return (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/60 animate-pulse">
                <AlertTriangle className="w-3 h-3 text-rose-500" />
                <span>{dueEval.dueText}</span>
              </span>
            );
          }
          if (dueEval.isDueToday) {
            return (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/60">
                <Flame className="w-3 h-3 fill-amber-500 text-amber-500" />
                <span>Tới hạn</span>
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/50">
              <Clock className="w-3 h-3 text-indigo-500" />
              <span>{dueEval.dueText}</span>
            </span>
          );
        })()}
      </div>

      {/* Main Target Word & Meaning */}
      <div className="space-y-1 my-1">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2 flex-wrap">
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              {word.word}
            </h3>
            {hasDistinctReading && (
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.5 rounded">
                [{word.reading}]
              </span>
            )}
          </div>

          {/* Audio Pronounce Button */}
          <button
            type="button"
            onClick={handleSpeak}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Nghe phát âm tiếng Nhật"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 line-clamp-1">
          {word.meaning}
        </p>
      </div>

      {/* Video Context Citation */}
      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 gap-2">
        <div className="flex items-center gap-1.5 truncate">
          {word.videoThumbnail ? (
            <img
              src={word.videoThumbnail}
              alt=""
              className="w-5 h-3.5 rounded object-cover shrink-0"
            />
          ) : (
            <Video className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          )}
          <span className="truncate">{lessonInfo.displayTitle}</span>
          <span className="font-mono text-[10px] text-slate-400 shrink-0">
            ({word.timestamp})
          </span>
        </div>

        {/* Tags */}
        <div className="flex items-center gap-1 shrink-0">
          {word.tags.slice(0, 1).map((t, idx) => (
            <span
              key={idx}
              className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500"
            >
              #{t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

