"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Subtitles,
  Bookmark,
  Plus,
  Play,
  RotateCcw,
  User,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Pin,
  Clock,
  Layers,
  Edit3,
  Trash2,
  Network,
  BookOpen,
} from "lucide-react";
import {
  SubtitleCue,
  CharacterSpeaker,
  formatSecondsToTimestamp,
  isPunctuationToken,
  TranscriptItem,
} from "./types";
import { TranscriptLearningUnit } from "@/types/curator-transcript";

/**
 * Khoanh vùng trực tiếp những từ bị đỏ (độ tin cậy thấp < 80%) trong chuỗi furigana HTML
 */
function highlightLowConfidenceInHtml(
  html: string,
  transcriptItems?: TranscriptItem[]
): string {
  if (!html || !transcriptItems || transcriptItems.length === 0) return html;

  const lowConfItems = transcriptItems.filter(
    (it) => !isPunctuationToken(it) && typeof it.confidence === "number" && it.confidence < 0.8
  );

  if (lowConfItems.length === 0) return html;

  let result = html;

  // Sắp xếp từ dài nhất trước để tránh xung đột chuỗi con
  const sorted = [...lowConfItems].sort((a, b) => {
    const aLen = (a.surface || a.text || "").length;
    const bLen = (b.surface || b.text || "").length;
    return bLen - aLen;
  });

  for (const item of sorted) {
    const surface = item.surface || item.text;
    if (!surface || !surface.trim()) continue;

    const confPercent = Math.round((item.confidence ?? 0) * 100);

    // Trường hợp 1: Từ tố nằm trong thẻ ruby, ví dụ: <ruby>surface<rt>reading</rt></ruby>
    const rubyRegex = new RegExp(
      `(<ruby>[^<]*?${surface}[^<]*?<rt>[^<]*?<\\/rt><\\/ruby>)`,
      "g"
    );

    if (rubyRegex.test(result)) {
      result = result.replace(
        rubyRegex,
        `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border-2 border-red-500 bg-red-50/90 dark:bg-red-950/60 text-red-600 dark:text-red-300 ring-2 ring-red-400/20 font-bold shadow-2xs mx-0.5 align-baseline" title="Độ tin cậy AI thấp: ${confPercent}% (Cần kiểm tra)">$1<span class="text-[9.5px] font-mono font-bold px-1 rounded bg-red-200 dark:bg-red-900/80 text-red-800 dark:text-red-200 leading-none">${confPercent}%</span></span>`
      );
    } else {
      // Trường hợp 2: Từ tố là văn bản thường nằm ngoài thẻ HTML
      const parts = result.split(/(<[^>]+>)/g);
      for (let i = 0; i < parts.length; i++) {
        if (i % 2 === 0 && parts[i].includes(surface)) {
          parts[i] = parts[i].replaceAll(
            surface,
            `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border-2 border-red-500 bg-red-50/90 dark:bg-red-950/60 text-red-600 dark:text-red-300 ring-2 ring-red-400/20 font-bold shadow-2xs mx-0.5 align-baseline" title="Độ tin cậy AI thấp: ${confPercent}% (Cần kiểm tra)">${surface}<span class="text-[9.5px] font-mono font-bold px-1 rounded bg-red-200 dark:bg-red-900/80 text-red-800 dark:text-red-200 leading-none">${confPercent}%</span></span>`
          );
        }
      }
      result = parts.join("");
    }
  }

  return result;
}

interface CueStudioListProps {
  cuesContainerRef: React.RefObject<HTMLDivElement>;
  cues: SubtitleCue[];
  filteredCues: SubtitleCue[];
  characters: CharacterSpeaker[];
  activeCueId: string | null;
  currentTime: number;
  isPlaying: boolean;
  editingCueId: string | null;
  editedText: string;
  editedMeaning: string;
  speakerMenuCueId: string | null;
  filterOnlyLearningUnits: boolean;
  approvedLearningUnitsCount: number;
  isReadOnly?: boolean;
  onSeekTo: (seconds: number) => void;
  onReplaySingle: (cue: SubtitleCue) => void;
  onToggleLearningUnit: (cue: SubtitleCue) => void;
  onAssignSpeaker: (cueId: string, speakerId?: string) => void;
  onOpenAddCharacter: () => void;
  onSetSpeakerMenuCueId: (cueId: string | null) => void;
  onStartEditCue: (cue: SubtitleCue) => void;
  onCancelEditCue: () => void;
  onSaveEditCue: (cueId: string) => void;
  onChangeEditedText: (text: string) => void;
  onChangeEditedMeaning: (meaning: string) => void;
  onInspectBunsetsu: (cue: SubtitleCue) => void;
  onOpenPinOov: (cue: SubtitleCue) => void;
  onEditKuromojiCue: (cue: SubtitleCue, index: number) => void;
  onInsertAfter: (cueId: string, index: number) => void;
  onDeleteCue: (cueId: string) => void;
  onAddNewCue: () => void;
  onTimestampEnforce: (cue: SubtitleCue, index: number) => void;
  onToggleFilterLearningUnits: () => void;
  onResetFilters: () => void;
  onViewLearningUnitDetail?: (cue: SubtitleCue, lu: TranscriptLearningUnit) => void;
}

export function CueStudioList({
  cuesContainerRef,
  cues,
  filteredCues,
  characters,
  activeCueId,
  currentTime,
  isPlaying,
  editingCueId,
  editedText,
  editedMeaning,
  speakerMenuCueId,
  filterOnlyLearningUnits,
  approvedLearningUnitsCount,
  isReadOnly = false,
  onSeekTo,
  onReplaySingle,
  onToggleLearningUnit,
  onAssignSpeaker,
  onOpenAddCharacter,
  onSetSpeakerMenuCueId,
  onStartEditCue,
  onCancelEditCue,
  onSaveEditCue,
  onChangeEditedText,
  onChangeEditedMeaning,
  onInspectBunsetsu,
  onOpenPinOov,
  onEditKuromojiCue,
  onInsertAfter,
  onDeleteCue,
  onAddNewCue,
  onTimestampEnforce,
  onToggleFilterLearningUnits,
  onResetFilters,
  onViewLearningUnitDetail,
}: CueStudioListProps) {
  // ─── Pagination State ───────────────────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const totalItems = filteredCues.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  // Tự động lùi trang nếu trang hiện tại vượt quá tổng số trang sau khi lọc
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // Chỉ tự động nhảy trang khi video đang phát (playback) và activeCue thực sự chuyển sang câu mới
  const prevActiveCueIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeCueId) return;
    if (isPlaying && activeCueId !== prevActiveCueIdRef.current) {
      prevActiveCueIdRef.current = activeCueId;
      const activeIndex = filteredCues.findIndex((c) => c.id === activeCueId);
      if (activeIndex !== -1) {
        const targetPage = Math.floor(activeIndex / pageSize) + 1;
        setCurrentPage(targetPage);
      }
    } else if (!isPlaying) {
      prevActiveCueIdRef.current = activeCueId;
    }
  }, [activeCueId, isPlaying, filteredCues, pageSize]);

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(totalItems, startIndex + pageSize);
  const paginatedCues = useMemo(() => {
    return filteredCues.slice(startIndex, endIndex);
  }, [filteredCues, startIndex, endIndex]);

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm overflow-hidden flex flex-col flex-1 min-h-0">
      {/* Khung Header */}
      <div className="p-3 sm:p-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/60 dark:bg-[#111822]/60 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-wrap sm:flex-nowrap">
          <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shrink-0">
            <Subtitles className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 shrink-0">
            Danh sách phân đoạn phụ đề
          </h3>

          {/* Learning Unit Filter / Counter */}
          <button
            type="button"
            onClick={onToggleFilterLearningUnits}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border shrink-0 ${
              filterOnlyLearningUnits
                ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                : "bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30 hover:bg-[#5B8267]/20"
            }`}
            title="Bấm để lọc xem riêng các câu đã thẩm định làm Flashcard"
          >
            <Bookmark className="w-3 h-3" />
            <span>
              Đã duyệt: {approvedLearningUnitsCount}/{cues.length} Learning Units
            </span>
          </button>
        </div>

        {/* Nút thêm câu mới */}
        <button
          type="button"
          onClick={onAddNewCue}
          disabled={isReadOnly}
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-xs transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          title={isReadOnly ? "Hệ thống đang tự động xử lý, không thể thêm câu" : "Thêm câu phân đoạn phụ đề mới"}
          aria-label="Thêm câu mới"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Cues Body */}
      <div
        ref={cuesContainerRef}
        className="p-3 sm:p-4 space-y-3 flex-1 overflow-y-auto min-h-0 pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#5B8267]/50"
      >
        {cues.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-[#151f28] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center mx-auto">
              <Plus className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                Video này chưa có phân đoạn phụ đề
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Bấm nút &ldquo;Thêm phân đoạn đầu tiên&rdquo; bên dưới hoặc dấu (+) ở góc trên để bắt đầu thêm câu thoại và phân rã từ vựng bằng Kuromoji Tokenizer.
              </p>
            </div>
            <button
              type="button"
              onClick={onAddNewCue}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm phân đoạn đầu tiên</span>
            </button>
          </div>
        ) : filteredCues.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-[#151f28] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 space-y-2">
            <Bookmark className="w-8 h-8 mx-auto opacity-40 text-slate-400" />
            <p className="text-xs">
              {filterOnlyLearningUnits
                ? "Chưa có câu thoại nào được duyệt làm Learning Unit. Bấm nút 'Duyệt Learning Unit' trên các câu đạt chuẩn để học viên lưu Flashcard."
                : "Không có câu thoại nào phù hợp với bộ lọc nhân vật đã chọn."}
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="px-3 py-1 rounded-lg text-xs font-semibold text-[#5B8267] hover:underline cursor-pointer"
            >
              Xem tất cả câu thoại
            </button>
          </div>
        ) : (
          paginatedCues.map((cue, index) => {
            const absoluteIndex = startIndex + index;
            const cueSequenceNum = (cue as any).originalSegment?.sequence || absoluteIndex + 1;
            const isActive = cue.id === activeCueId;
            const isEditing = cue.id === editingCueId;
            const currentSpeaker = characters.find((ch) => ch.id === cue.speakerId);
            const speakerColor = currentSpeaker?.badgeColor || "#5B8267";

            // Realtime continuous perimeter progress (0.0 -> 1.0)
            const cueDuration = Math.max(0.1, cue.endTime - cue.startTime);
            const elapsed = Math.max(0, Math.min(cueDuration, currentTime - cue.startTime));
            const cueProgress = elapsed / cueDuration;

            const transcriptItems: TranscriptItem[] =
              cue.transcriptItems || (cue as any).originalSegment?.transcriptItems || [];
            const lowConfidenceTokens = transcriptItems.filter(
              (it) => !isPunctuationToken(it) && typeof it.confidence === "number" && it.confidence < 0.8
            );
            const highlightedFuriganaHtml = highlightLowConfidenceInHtml(
              cue.furiganaHtml,
              transcriptItems
            );

            return (
              <div
                key={cue.id}
                id={`cue-${cue.id}`}
                onClick={() => {
                  if (!isEditing) {
                    onSeekTo(cue.startTime);
                  }
                }}
                className={`w-full block relative group rounded-2xl p-3 sm:p-3.5 transition-all cursor-pointer border ${
                  isActive
                    ? "bg-[#5B8267]/5 dark:bg-[#5B8267]/10 border-[#5B8267] dark:border-[#5B8267] shadow-sm"
                    : "bg-white dark:bg-[#121920] border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >

                {/* Card Top: Sequence, Timestamp, Speaker Assign & Badges */}
                <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-slate-100 dark:border-slate-800/80 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-400">
                      #{cueSequenceNum}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReplaySingle(cue);
                      }}
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#2E90D9] bg-[#2E90D9]/10 px-2 py-0.5 rounded-md hover:bg-[#2E90D9]/20 transition-colors"
                      title="Phát lại riêng câu này 1 lần (Single Replay)"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>
                        {formatSecondsToTimestamp(cue.startTime)} → {formatSecondsToTimestamp(cue.endTime)}
                      </span>
                    </button>

                    {/* Speaker Assignment Badge with Dropdown */}
                    <div className="relative">
                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isReadOnly) return;
                          onSetSpeakerMenuCueId(speakerMenuCueId === cue.id ? null : cue.id);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-all max-w-[140px] truncate ${
                          isReadOnly ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
                        }`}
                        style={{
                          backgroundColor: `${speakerColor}15`,
                          borderColor: `${speakerColor}40`,
                          color: speakerColor,
                        }}
                        title={isReadOnly ? "Hệ thống đang xử lý, không thể đổi nhân vật" : "Gán nhân vật cho câu thoại này"}
                      >
                        <User className="w-3 h-3 shrink-0" />
                        <span className="truncate">{currentSpeaker?.name || "Chưa gán vai"}</span>
                        {!isReadOnly && <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />}
                      </button>

                      {speakerMenuCueId === cue.id && (
                        <>
                          <div
                            className="fixed inset-0 z-30"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSetSpeakerMenuCueId(null);
                            }}
                          />
                          <div
                            className="absolute left-0 top-full mt-1 z-40 w-52 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden py-1 text-xs"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800">
                              Chọn nhân vật nói
                            </div>
                            <div className="max-h-48 overflow-y-auto">
                              {characters.map((ch) => {
                                const isSelected = cue.speakerId === ch.id;
                                return (
                                  <button
                                    key={ch.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onAssignSpeaker(cue.id, ch.id);
                                      onSetSpeakerMenuCueId(null);
                                    }}
                                    className={`w-full text-left px-3 py-1.5 flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer ${
                                      isSelected ? "bg-[#5B8267]/10 font-bold" : ""
                                    }`}
                                  >
                                    <span className="flex items-center gap-2 truncate">
                                      <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                        style={{ backgroundColor: ch.badgeColor }}
                                      />
                                      <span className="truncate text-slate-800 dark:text-slate-200">
                                        {ch.name}
                                      </span>
                                    </span>
                                    {isSelected && <Check className="w-3.5 h-3.5 text-[#5B8267]" />}
                                  </button>
                                );
                              })}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAssignSpeaker(cue.id, undefined);
                                  onSetSpeakerMenuCueId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 flex items-center gap-2 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border-t border-slate-100 dark:border-slate-800 cursor-pointer text-[11px]"
                              >
                                <User className="w-3.5 h-3.5 text-slate-400" />
                                <span>Bỏ gán vai (Chưa gán)</span>
                              </button>
                            </div>

                            <div className="p-1 border-t border-slate-100 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSetSpeakerMenuCueId(null);
                                  onOpenAddCharacter();
                                }}
                                className="w-full text-left px-2 py-1 rounded-lg text-[11px] font-medium text-[#5B8267] hover:bg-[#5B8267]/10 flex items-center gap-1.5 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Tạo nhân vật mới...</span>
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Learning Unit (Flashcard) Toggle */}
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isReadOnly) return;
                        onToggleLearningUnit(cue);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-semibold border transition-all ${
                        isReadOnly ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
                      } ${
                        cue.isLearningUnit
                          ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/40 shadow-xs hover:bg-[#5B8267]/25"
                          : "bg-slate-100/70 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 border-dashed border-slate-300 dark:border-slate-700 hover:text-slate-600 dark:hover:text-slate-300 hover:border-slate-400"
                      }`}
                      title={
                        isReadOnly
                          ? "Hệ thống đang tự động trích xuất học liệu, không thể thẩm định thủ công lúc này"
                          : cue.isLearningUnit
                            ? "Đạt chuẩn ngữ pháp – Học viên có thể lưu vào Flashcard. Bấm để bỏ duyệt."
                            : "Chưa duyệt làm Learning Unit. Bấm để thẩm định và phê duyệt cho Flashcard."
                      }
                    >
                      <Bookmark className={`w-3 h-3 ${cue.isLearningUnit ? "fill-[#5B8267]" : ""}`} />
                      <span>{cue.isLearningUnit ? "Đã duyệt Learning Unit" : "Duyệt Learning Unit"}</span>
                    </button>

                    {cue.isDriftFlagged && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Lệch mốc
                      </span>
                    )}

                    {cue.isOovPinned && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                        <Pin className="w-3 h-3 text-amber-600 fill-amber-600" />
                        <span>OOV: {cue.pinnedOovToken}</span>
                      </span>
                    )}

                    {cue.transcriptItems?.some((it) => !it.startTime || !it.endTime) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTimestampEnforce(cue, index + 1);
                        }}
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1 hover:bg-amber-500/25 cursor-pointer"
                        title="Bấm để phân bổ timestamp cho các từ thiếu mốc"
                      >
                        <Clock className="w-3 h-3" />
                        <span>⚠️ Thiếu mốc</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Card Body: Japanese Text with Furigana (or Editing Mode) */}
                {isEditing ? (
                  <div className="space-y-2 my-2" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={editedText}
                      onChange={(e) => onChangeEditedText(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm font-japanese rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      placeholder="Nội dung tiếng Nhật..."
                    />
                    <input
                      type="text"
                      value={editedMeaning}
                      onChange={(e) => onChangeEditedMeaning(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                      placeholder="Bản dịch tiếng Việt..."
                    />
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={onCancelEditCue}
                        className="px-2.5 py-1 rounded text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveEditCue(cue.id)}
                        className="px-3 py-1 rounded text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] cursor-pointer"
                      >
                        Lưu
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 my-2.5">
                    <div
                      className="font-japanese text-base font-bold text-slate-900 dark:text-white furigana-line block w-full break-words select-text"
                      style={{ lineHeight: 2.2 }}
                      dangerouslySetInnerHTML={{ __html: highlightedFuriganaHtml }}
                    />
                    <div className="block w-full text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 font-medium leading-relaxed bg-slate-50/80 dark:bg-[#16202c]/80 px-2.5 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-800/60">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1.5 select-none">
                        Dịch:
                      </span>
                      <span>{cue.vietnameseMeaning || <span className="italic text-slate-400">Chưa có bản dịch</span>}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {cue.bunsetsuList.map((b) => (
                          <span
                            key={b.id}
                            className="px-2 py-0.5 rounded text-[10px] font-japanese flex items-center gap-1 transition-all bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                          >
                            <strong>{b.surface}</strong>
                            <span className="text-[9px] font-mono text-[#5B8267]">
                              ({b.relation})
                            </span>
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectBunsetsu(cue);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 transition-colors shrink-0 cursor-pointer"
                        title="Xem sơ đồ cây quan hệ cú pháp phụ thuộc 係り受け"
                      >
                        <Network className="w-3 h-3" />
                        <span>Cú pháp phụ thuộc</span>
                      </button>
                    </div>

                    {/* Learning Units (Đơn vị học tập) in Segment */}
                    {cue.learningUnits && cue.learningUnits.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-dashed border-slate-200/70 dark:border-slate-800/70">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#7ba989] flex items-center gap-1">
                          <BookOpen className="w-3 h-3" />
                          Đơn vị học tập ({cue.learningUnits.length}):
                        </span>
                        {cue.learningUnits.map((lu) => {
                          const expr =
                            lu.tokenSurface ||
                            lu.knowledgeUnit?.expression ||
                            "Từ vựng";
                          const read = lu.reading || lu.knowledgeUnit?.reading;
                          const jlpt =
                            lu.jlptLevel ||
                            lu.knowledgeUnit?.proficiencyLevel ||
                            "N3";
                          return (
                            <button
                              key={lu.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onViewLearningUnitDetail?.(cue, lu);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-japanese bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 transition-all cursor-pointer shadow-2xs hover:scale-102"
                              title={`Xem chi tiết đơn vị học tập: ${expr}`}
                            >
                              <span className="font-bold">{expr}</span>
                              {read && read !== expr && (
                                <span className="text-[9.5px] opacity-75">
                                  ({read})
                                </span>
                              )}
                              <span className="text-[8.5px] px-1 py-0.2 rounded bg-[#5B8267] text-white font-sans font-bold">
                                {jlpt}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Card Footer: Action Toolbar */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  {/* Left: Replay Status Indicator / Click Hint */}
                  {isActive ? (
                    <div
                      className="flex items-center gap-1.5 text-[11px] font-semibold select-none"
                      style={{ color: speakerColor }}
                    >
                      <span
                        className="w-2 h-2 rounded-full animate-ping shrink-0"
                        style={{ backgroundColor: speakerColor }}
                      />
                      <span>
                        {isPlaying ? "Đang phát" : "Tạm dừng"} ({Math.round(cueProgress * 100)}%)
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 font-medium group-hover:text-[#5B8267] transition-colors select-none">
                      <Play className="w-3 h-3 fill-current opacity-70" />
                      <span>Bấm thẻ để phát lại</span>
                    </div>
                  )}

                  <div className="flex items-center gap-1">
                    {/* Inspect Bunsetsu Modal Trigger */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectBunsetsu(cue);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[#2E90D9] hover:bg-[#2E90D9]/10 transition-colors font-semibold min-h-[36px] cursor-pointer"
                      title="Xem chi tiết phân tích ngữ pháp Bunsetsu & Token"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Xem phân tích</span>
                    </button>

                    {/* Ghim OOV */}
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenPinOov(cue);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[36px] ${
                          cue.isOovPinned
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/25"
                            : "text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                        }`}
                        title="Ghim từ vựng / từ lóng (OOV) trong câu này vào hàng đợi kiểm định"
                      >
                        <Pin className={`w-3.5 h-3.5 ${cue.isOovPinned ? "fill-current" : ""}`} />
                        <span>{cue.isOovPinned ? "Đã ghim OOV" : "Ghim OOV"}</span>
                      </button>
                    )}

                    {/* Sửa câu (Kuromoji Tokenizer & Furigana) */}
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditKuromojiCue(cue, cueSequenceNum);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors cursor-pointer min-h-[36px]"
                        title="Chỉnh sửa cú pháp câu với Kuromoji Tokenizer & Furigana"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Sửa câu</span>
                      </button>
                    )}

                    {/* Chèn câu sau */}
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInsertAfter(cue.id, cueSequenceNum);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer min-h-[36px]"
                        title="Chèn thêm câu thoại mới ngay sau câu này"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Chèn sau</span>
                      </button>
                    )}

                    {/* Delete Cue */}
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCue(cue.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer min-h-[36px]"
                        title="Xóa câu này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ── Footer Phân trang Segment (Tránh kéo dài vô tận) ── */}
      {totalItems > 0 && (
        <div className="px-3 py-2.5 sm:px-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#111822]/80 shrink-0 flex items-center justify-between gap-2 flex-wrap text-xs select-none">
          {/* Thông tin số lượng */}
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <span>Hiển thị</span>
            <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
              {startIndex + 1}–{endIndex}
            </span>
            <span>/</span>
            <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
              {totalItems}
            </span>
            <span className="hidden sm:inline">câu</span>
          </div>

          {/* Điều hướng trang & nút số */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2630] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Trang trước"
              aria-label="Trang trước"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            {/* Các số trang */}
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => {
                  if (totalPages <= 5) return true;
                  return p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1;
                })
                .map((p, idx, arr) => {
                  const prev = arr[idx - 1];
                  const showEllipsis = prev && p - prev > 1;
                  return (
                    <React.Fragment key={p}>
                      {showEllipsis && (
                        <span className="px-1 text-slate-400 font-mono text-[11px]">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(p)}
                        className={`min-w-[26px] h-[26px] px-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                          p === currentPage
                            ? "bg-[#5B8267] text-white shadow-2xs font-bold"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                        }`}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  );
                })}
            </div>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2630] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Trang sau"
              aria-label="Trang sau"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Chọn số câu / trang */}
          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="hidden sm:inline">Mỗi trang:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                const nextSize = Number(e.target.value);
                setPageSize(nextSize);
                setCurrentPage(1);
              }}
              className="px-2 py-1 rounded-lg bg-white dark:bg-[#1c2630] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
            >
              <option value={5}>5 câu</option>
              <option value={10}>10 câu</option>
              <option value={20}>20 câu</option>
              <option value={50}>50 câu</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
