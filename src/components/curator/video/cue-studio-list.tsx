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
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  Clock,
  Edit3,
  Trash2,
  BookOpen,
  Loader2,
  Network,
  Sparkles,
  CheckCircle2,
  Scissors,
  SlidersHorizontal,
} from "lucide-react";
import {
  SubtitleCue,
  CharacterSpeaker,
  formatSecondsToTimestamp,
  isPunctuationToken,
  LOW_CONFIDENCE_THRESHOLD,
  MIN_CONFIDENCE_THRESHOLD,
  MAX_CONFIDENCE_THRESHOLD,
  TranscriptItem,
} from "./types";
import { TranscriptLearningUnit } from "@/types/curator-transcript";

type HighlightHtmlChunk =
  | { kind: "ruby"; html: string; text: string }
  | { kind: "tag" | "highlighted"; html: string }
  | { kind: "text"; text: string };

function buildLowConfidenceSpanHtml(contentHtml: string, confPercent: number): string {
  return `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border-2 border-red-500 bg-red-50/90 dark:bg-red-950/60 text-red-600 dark:text-red-300 ring-2 ring-red-400/20 font-bold shadow-2xs mx-0.5 align-baseline" title="Độ tin cậy AI thấp: ${confPercent}% (Cần kiểm tra)">${contentHtml}<span class="text-[9.5px] font-mono font-bold px-1 rounded bg-red-200 dark:bg-red-900/80 text-red-800 dark:text-red-200 leading-none">${confPercent}%</span></span>`;
}

/**
 * Khoanh vùng trực tiếp những từ có độ tin cậy thấp (< threshold) trong chuỗi furigana HTML.
 * Duyệt tuần tự theo vị trí token để tránh bọc lồng/xếp chồng thẻ <span> khi cùng một từ xuất hiện nhiều lần trong câu.
 */
function highlightLowConfidenceInHtml(
  html: string,
  transcriptItems?: TranscriptItem[],
  threshold = LOW_CONFIDENCE_THRESHOLD
): string {
  if (!html || !transcriptItems || transcriptItems.length === 0) return html;

  const hasLowConf = transcriptItems.some(
    (it) =>
      !isPunctuationToken(it) &&
      typeof it.confidence === "number" &&
      it.confidence < threshold
  );
  if (!hasLowConf) return html;

  const rawParts = html.split(/(<ruby>[\s\S]*?<\/ruby>|<[^>]+>)/g);
  const chunks: HighlightHtmlChunk[] = [];
  for (const part of rawParts) {
    if (!part) continue;
    if (part.startsWith("<ruby>") && part.endsWith("</ruby>")) {
      const baseText = part.replace(/<rt>[\s\S]*?<\/rt>/g, "").replace(/<[^>]+>/g, "");
      chunks.push({ kind: "ruby", html: part, text: baseText });
    } else if (part.startsWith("<") && part.endsWith(">")) {
      chunks.push({ kind: "tag", html: part });
    } else {
      chunks.push({ kind: "text", text: part });
    }
  }

  const orderedItems = transcriptItems
    .map((it, idx) => ({ it, idx }))
    .sort((a, b) => (a.it.sequence ?? a.idx) - (b.it.sequence ?? b.idx))
    .map((entry) => entry.it);

  let chunkIdx = 0;
  let textOffset = 0;

  for (const item of orderedItems) {
    const surface = (item.surface || item.text || "").trim();
    if (!surface) continue;

    const isLowConf =
      !isPunctuationToken(item) &&
      typeof item.confidence === "number" &&
      item.confidence < threshold;
    const confPercent = Math.round((item.confidence ?? 0) * 100);

    for (let s = chunkIdx; s < chunks.length; s++) {
      const chunk = chunks[s];
      const offset = s === chunkIdx ? textOffset : 0;

      if (chunk.kind === "ruby") {
        if (!chunk.text.includes(surface)) continue;

        if (isLowConf) {
          chunks[s] = {
            kind: "highlighted",
            html: buildLowConfidenceSpanHtml(chunk.html, confPercent),
          };
          chunkIdx = s + 1;
          textOffset = 0;
        } else if (chunk.text === surface || chunk.text.endsWith(surface)) {
          chunkIdx = s + 1;
          textOffset = 0;
        } else {
          chunkIdx = s;
          textOffset = 0;
        }
        break;
      }

      if (chunk.kind !== "text") continue;

      const foundAt = chunk.text.indexOf(surface, offset);
      if (foundAt === -1) continue;

      if (isLowConf) {
        const replacement: HighlightHtmlChunk[] = [];
        if (foundAt > 0) {
          replacement.push({ kind: "text", text: chunk.text.slice(0, foundAt) });
        }
        replacement.push({
          kind: "highlighted",
          html: buildLowConfidenceSpanHtml(surface, confPercent),
        });
        const afterText = chunk.text.slice(foundAt + surface.length);
        if (afterText) {
          replacement.push({ kind: "text", text: afterText });
        }

        chunks.splice(s, 1, ...replacement);
        if (afterText) {
          chunkIdx = s + replacement.length - 1;
          textOffset = 0;
        } else {
          chunkIdx = s + replacement.length;
          textOffset = 0;
        }
      } else {
        const nextOffset = foundAt + surface.length;
        if (nextOffset >= chunk.text.length) {
          chunkIdx = s + 1;
          textOffset = 0;
        } else {
          chunkIdx = s;
          textOffset = nextOffset;
        }
      }
      break;
    }
  }

  return chunks.map((chunk) => (chunk.kind === "text" ? chunk.text : chunk.html)).join("");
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
  filterOnlyLowConfidence?: boolean;
  lowConfidenceThreshold?: number;
  onChangeLowConfidenceThreshold?: (threshold: number) => void;
  approvedLearningUnitsCount: number;
  isReadOnly?: boolean;
  isProcessing?: boolean;
  isReviewed?: boolean;
  isTranscriptReviewed?: boolean;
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
  onInspectBunsetsu?: (cue: SubtitleCue) => void;
  onOpenPinOov?: (cue: SubtitleCue) => void;
  onEditKuromojiCue: (cue: SubtitleCue, index: number) => void;
  onSplitCue?: (cue: SubtitleCue, index: number) => void;
  onInsertAfter?: (cueId: string, index: number) => void;
  onDeleteCue: (cueId: string) => void;
  onAddNewCue: () => void;
  onTimestampEnforce: (cue: SubtitleCue, index: number) => void;
  onToggleFilterLearningUnits: () => void;
  onResetFilters: () => void;
  onViewLearningUnitDetail?: (cue: SubtitleCue, lu: TranscriptLearningUnit) => void;
  videoStatus?: string;
  isGeneratingTranscript?: boolean;
  onStartGenerateTranscript?: () => void;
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
  filterOnlyLowConfidence = false,
  lowConfidenceThreshold = LOW_CONFIDENCE_THRESHOLD,
  onChangeLowConfidenceThreshold,
  approvedLearningUnitsCount,
  isReadOnly = false,
  isProcessing,
  isReviewed = false,
  isTranscriptReviewed = false,
  videoStatus,
  isGeneratingTranscript = false,
  onStartGenerateTranscript,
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
  onSplitCue,
  onInsertAfter,
  onDeleteCue,
  onAddNewCue,
  onTimestampEnforce,
  onToggleFilterLearningUnits,
  onResetFilters,
  onViewLearningUnitDetail,
}: CueStudioListProps) {
  const isProcessingState = isProcessing ?? videoStatus === "processing";
  const canShowVietnameseSubtitle =
    videoStatus === "reviewing" || videoStatus === "approved";
  const isDraftOrPendingWithoutTranscript =
    videoStatus === "draft" ||
    (videoStatus === "pending" && cues.length === 0);
  const isCreatingTranscript =
    Boolean(isGeneratingTranscript) ||
    (videoStatus === "processing" && cues.length === 0);
  const isAddCueDisabled =
    isReadOnly || isReviewed || isDraftOrPendingWithoutTranscript || isCreatingTranscript;
  const shouldHighlightLowConfidence = !(
    isReviewed ||
    isTranscriptReviewed ||
    videoStatus === "reviewing" ||
    videoStatus === "approved" ||
    videoStatus === "archived"
  );

  // ─── Confidence Adjuster & Pagination State ──────────────────────────────────
  const [isConfidenceMenuOpen, setIsConfidenceMenuOpen] = useState(false);
  const thresholdPercent = Math.round(lowConfidenceThreshold * 100);
  const minThresholdPercent = Math.round(MIN_CONFIDENCE_THRESHOLD * 100);
  const maxThresholdPercent = Math.round(MAX_CONFIDENCE_THRESHOLD * 100);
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
    if (activeCueId !== prevActiveCueIdRef.current) {
      prevActiveCueIdRef.current = activeCueId;
      const activeIndex = filteredCues.findIndex((c) => c.id === activeCueId);
      if (activeIndex !== -1) {
        const targetPage = Math.floor(activeIndex / pageSize) + 1;
        setCurrentPage(targetPage);
      }
    }
  }, [activeCueId, filteredCues, pageSize]);

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(totalItems, startIndex + pageSize);
  const paginatedCues = useMemo(() => {
    return filteredCues.slice(startIndex, endIndex);
  }, [filteredCues, startIndex, endIndex]);

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm flex flex-col flex-1 min-h-0">
      {/* Khung Header */}
      <div className="p-3 sm:p-3.5 border-b border-slate-200/80 dark:border-slate-800 rounded-t-2xl flex items-center justify-between gap-2 bg-slate-50/60 dark:bg-[#111822]/60 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-wrap sm:flex-nowrap">
          <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shrink-0">
            <Subtitles className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 shrink-0">
            Danh sách phân đoạn phụ đề
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Nút điều chỉnh ngưỡng confidence (90% -> 50%) khi video ở trạng thái đang xử lý */}
          {videoStatus === "processing" &&
            shouldHighlightLowConfidence &&
            onChangeLowConfidenceThreshold && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsConfidenceMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border border-red-200 dark:border-red-900/60 bg-red-50/90 dark:bg-red-950/40 text-red-600 dark:text-red-300 hover:bg-red-100/80 dark:hover:bg-red-950/60 transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
                  title={`Điều chỉnh ngưỡng độ tin cậy AI để hiện khung đỏ (${minThresholdPercent}% - ${maxThresholdPercent}%)`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span>Ngưỡng tin cậy &lt; {thresholdPercent}%</span>
                  <ChevronDown className="w-3 h-3 opacity-75 shrink-0" />
                </button>

                {isConfidenceMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setIsConfidenceMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-full mt-1.5 z-40 w-72 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl p-3.5 space-y-3 animate-in fade-in zoom-in-95">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          Ngưỡng độ tin cậy
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-900/70">
                          &lt; {thresholdPercent}%
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        {[90, 80, 70, 60, 50].map((pct) => {
                          const isActive = thresholdPercent === pct;
                          return (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => onChangeLowConfidenceThreshold(pct / 100)}
                              className={`py-1 rounded-lg text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                                isActive
                                  ? "bg-red-500 text-white border-red-500 shadow-2xs"
                                  : "bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                              }`}
                            >
                              {pct}%
                            </button>
                          );
                        })}
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Từ có độ tin cậy dưới {thresholdPercent}% sẽ được khoanh khung đỏ để kiểm tra.
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

          {/* Nút thêm câu mới - Disable khi đã xuất bản/lưu trữ hoặc video chờ kiểm định chưa có văn bản phân đoạn */}
          <button
            type="button"
            onClick={isAddCueDisabled ? undefined : onAddNewCue}
            disabled={isAddCueDisabled}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center bg-[#5B8267] text-white shadow-xs transition-colors shrink-0 ${
              isAddCueDisabled
                ? "opacity-40 cursor-not-allowed"
                : "hover:bg-[#4a6b54] cursor-pointer"
            }`}
            title={
              isReadOnly || isReviewed
                ? "Video đã xuất bản hoặc lưu trữ, không thể thêm câu mới"
                : isCreatingTranscript
                  ? "Đang tạo văn bản phân đoạn, vui lòng chờ hoàn tất"
                  : isDraftOrPendingWithoutTranscript
                    ? "Vui lòng tạo văn bản phân đoạn trước khi thêm câu mới"
                    : "Thêm câu phân đoạn phụ đề mới"
            }
            aria-label="Thêm câu mới"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Cues Body */}
      <div
        ref={cuesContainerRef}
        className="p-3 sm:p-4 space-y-3 flex-1 overflow-y-auto min-h-0 pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#5B8267]/50"
      >
        {cues.length === 0 ? (
          videoStatus === "processing" ? (
            <div className="p-8 text-center bg-white dark:bg-[#151f28] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center mx-auto">
                <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center justify-center gap-2">
                  <span>Đang tạo văn bản</span>
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] animate-bounce" />
                  </span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm mx-auto leading-relaxed">
                  Hệ thống đang tự động nhận diện giọng nói và tạo văn bản phân đoạn cho video này. Vui lòng chờ trong giây lát...
                </p>
              </div>
            </div>
          ) : videoStatus?.toLowerCase() === "rejected" ? (
            <div className="p-8 text-center bg-white dark:bg-[#151f28] rounded-2xl border border-dashed border-rose-300 dark:border-rose-900/60 text-slate-400 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-rose-600 dark:text-rose-400">
                  Video đã bị từ chối
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm mx-auto leading-relaxed">
                  Video này đã bị từ chối nên không thể tạo văn bản.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-white dark:bg-[#151f28] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <Subtitles className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                  Chưa tạo văn bản phân đoạn
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm mx-auto leading-relaxed">
                  {videoStatus === "draft"
                    ? "Video này đang ở trạng thái Bản nháp. Hãy bấm nút 'Tạo nội dung hội thoại' để kích hoạt AI nhận diện giọng nói và bóc tách câu thoại."
                    : "Video này đang chờ kiểm định và chưa được tạo văn bản. Hãy bấm nút 'Tạo nội dung hội thoại' để kích hoạt AI bóc tách câu thoại."}
                </p>
                {onStartGenerateTranscript && (
                  <div className="mt-3.5">
                    <button
                      type="button"
                      onClick={onStartGenerateTranscript}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Tạo nội dung hội thoại</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        ) : filteredCues.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-[#151f28] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 space-y-2">
            <Bookmark className="w-8 h-8 mx-auto opacity-40 text-slate-400" />
            <p className="text-xs">
              {filterOnlyLowConfidence
                ? `Không có câu thoại nào có từ có độ tin cậy dưới ${thresholdPercent}%.`
                : filterOnlyLearningUnits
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
            const rawSpeakerLabel = (cue as any).originalSegment?.transcriptSpeaker?.speakerLabel;
            const rawSpeakerId = (cue as any).originalSegment?.transcriptSpeaker?.id;
            const rawSpeakerSpkId = (cue as any).originalSegment?.speakerId || (cue as any).originalSegment?.transcriptSpeaker?.speakerId;
            const currentSpeaker =
              characters.find((ch) => ch.id === cue.speakerId) ||
              characters.find((ch) => (ch as any).label && (ch as any).label === cue.speakerId) ||
              characters.find((ch) => (ch as any).speakerId && (ch as any).speakerId === cue.speakerId) ||
              characters.find((ch) => rawSpeakerLabel && (ch.id === rawSpeakerLabel || (ch as any).label === rawSpeakerLabel)) ||
              characters.find((ch) => rawSpeakerId && (ch.id === rawSpeakerId || (ch as any).label === rawSpeakerId)) ||
              characters.find((ch) => rawSpeakerSpkId && ((ch as any).speakerId === rawSpeakerSpkId || ch.id === rawSpeakerSpkId)) ||
              characters.find((ch) => cue.speakerId && ch.name && ch.name.toLowerCase() === cue.speakerId.toLowerCase());

            const isAssignedValid = Boolean(
              currentSpeaker &&
              currentSpeaker.name &&
              currentSpeaker.name !== "Chưa gán vai" &&
              !currentSpeaker.name.toLowerCase().startsWith("spk_")
            );

            const rawSegSpeakerName = (cue as any).originalSegment?.transcriptSpeaker?.name;
            const hasRawSegValidName = Boolean(
              rawSegSpeakerName &&
              rawSegSpeakerName !== "Chưa gán vai" &&
              !rawSegSpeakerName.toLowerCase().startsWith("spk_")
            );

            const speakerName = isAssignedValid
              ? currentSpeaker!.name
              : hasRawSegValidName
                ? rawSegSpeakerName
                : "Chưa gán vai";

            const speakerColor =
              (isAssignedValid && (currentSpeaker?.badgeColor || (currentSpeaker as any)?.themeColor)) ||
              (cue as any).originalSegment?.transcriptSpeaker?.themeColor ||
              "#5B8267";

            const isUnassigned =
              !speakerName ||
              speakerName === "Chưa gán vai" ||
              speakerName.toLowerCase().startsWith("spk_");

            const activeSpeakerColor = !isUnassigned && speakerColor ? speakerColor : null;

            // Realtime continuous perimeter progress (0.0 -> 1.0)
            const cueDuration = Math.max(0.1, cue.endTime - cue.startTime);
            const elapsed = Math.max(0, Math.min(cueDuration, currentTime - cue.startTime));
            const cueProgress = elapsed / cueDuration;

            const transcriptItems: TranscriptItem[] =
              cue.transcriptItems || (cue as any).originalSegment?.transcriptItems || [];
            const lowConfidenceTokens = transcriptItems.filter(
              (it) =>
                !isPunctuationToken(it) &&
                typeof it.confidence === "number" &&
                it.confidence < lowConfidenceThreshold
            );
            const highlightedFuriganaHtml = shouldHighlightLowConfidence
              ? highlightLowConfidenceInHtml(
                  cue.furiganaHtml,
                  transcriptItems,
                  lowConfidenceThreshold
                )
              : cue.furiganaHtml;

            return (
              <div
                key={cue.id}
                id={`cue-${cue.id}`}
                onClick={() => {
                  if (!isEditing) {
                    onSeekTo(cue.startTime);
                  }
                }}
                className={`w-full block relative group rounded-2xl p-3 sm:p-3.5 transition-all cursor-pointer border ${isActive
                  ? "bg-[#5B8267]/5 dark:bg-[#5B8267]/10 border-[#5B8267] dark:border-[#5B8267] shadow-sm"
                  : "bg-white dark:bg-[#121920] border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                style={
                  activeSpeakerColor
                    ? {
                      borderLeftColor: activeSpeakerColor,
                      borderLeftWidth: "4px",
                    }
                    : undefined
                }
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
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#5B8267] dark:text-[#7ba989] bg-[#5B8267]/10 px-2 py-0.5 rounded-md hover:bg-[#5B8267]/20 transition-colors"
                      title="Phát lại riêng câu này 1 lần (Single Replay)"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>
                        {formatSecondsToTimestamp(cue.startTime)} → {formatSecondsToTimestamp(cue.endTime)}
                      </span>
                    </button>

                    {/* Speaker Badge (Static, không dropdown) */}
                    {(() => {
                      const displaySpeakerName = isAssignedValid ? currentSpeaker?.name : hasRawSegValidName ? rawSegSpeakerName : null;
                      const displayAvatarUrl = currentSpeaker?.avatarUrl || (cue as any).originalSegment?.transcriptSpeaker?.avatarUrl || (cue as any).originalSegment?.transcriptSpeaker?.avatarKey;

                      if (!displaySpeakerName || isUnassigned) {
                        return (
                          <span
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold border border-slate-200 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 max-w-[160px] truncate select-none shadow-2xs"
                            title="Chưa gán vai"
                          >
                            <span className="w-3.5 h-3.5 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0">
                              <User className="w-2.5 h-2.5" />
                            </span>
                            <span className="truncate">Chưa gán vai</span>
                          </span>
                        );
                      }

                      return (
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold border max-w-[160px] truncate select-none shadow-2xs"
                          style={{
                            backgroundColor: `${speakerColor}15`,
                            borderColor: `${speakerColor}40`,
                            color: speakerColor,
                          }}
                          title={`Nhân vật: ${displaySpeakerName}`}
                        >
                          {displayAvatarUrl ? (
                            <img
                              src={displayAvatarUrl}
                              alt={displaySpeakerName}
                              className="w-3.5 h-3.5 rounded-full object-cover shrink-0 border border-white/40 shadow-2xs"
                            />
                          ) : (
                            <span
                              className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8.5px] font-bold text-white shrink-0 shadow-2xs"
                              style={{ backgroundColor: speakerColor }}
                            >
                              {displaySpeakerName.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span className="truncate">{displaySpeakerName}</span>
                        </span>
                      );
                    })()}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {cue.isDriftFlagged && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Lệch mốc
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
                    {canShowVietnameseSubtitle && (
                      <input
                        type="text"
                        value={editedMeaning}
                        onChange={(e) => onChangeEditedMeaning(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                        placeholder="Bản dịch tiếng Việt..."
                      />
                    )}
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
                      className={`font-japanese text-base font-bold furigana-line block w-full break-words select-text transition-colors ${!activeSpeakerColor ? "text-slate-900 dark:text-white" : ""
                        }`}
                      style={{
                        lineHeight: 2.2,
                        color: activeSpeakerColor || undefined,
                      }}
                      dangerouslySetInnerHTML={{ __html: highlightedFuriganaHtml }}
                    />
                    {canShowVietnameseSubtitle && (
                      <div className="block w-full text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 font-medium leading-relaxed bg-slate-50/80 dark:bg-[#16202c]/80 px-2.5 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-800/60">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1.5 select-none">
                          Dịch:
                        </span>
                        <span>{cue.vietnameseMeaning || <span className="italic text-slate-400">Chưa có bản dịch</span>}</span>
                      </div>
                    )}

                    {/* Cú pháp phụ thuộc (Interactive Syntax Tree) */}
                    {onInspectBunsetsu && (
                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectBunsetsu(cue);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 transition-colors shrink-0 cursor-pointer shadow-2xs"
                          title="Xem sơ đồ cây quan hệ cú pháp phụ thuộc 係り受け (Interactive Syntax Tree)"
                        >
                          <Network className="w-3.5 h-3.5" />
                          <span>Cú pháp phụ thuộc</span>
                        </button>
                      </div>
                    )}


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
                          const rawLevel =
                            lu.knowledgeUnit?.proficiencyLevel || lu.jlptLevel;
                          let jlpt =
                            (typeof rawLevel === "object" && rawLevel !== null
                              ? rawLevel.code || rawLevel.name
                              : rawLevel) || "N3";
                          if (
                            typeof jlpt === "string" &&
                            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(jlpt)
                          ) {
                            jlpt = "N3";
                          }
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
                    {/* Sửa câu (Kuromoji Tokenizer & Furigana) - Luôn cho phép khi chưa xuất bản/lưu trữ */}
                    {!isReadOnly && !isReviewed && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditKuromojiCue(cue, cueSequenceNum);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors cursor-pointer min-h-[36px]"
                        title={isProcessingState ? "Chỉnh sửa nội dung câu tiếng Nhật (Trạng thái Processing)" : "Chỉnh sửa cú pháp câu với Kuromoji Tokenizer & Furigana"}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Sửa câu</span>
                      </button>
                    )}

                    {/* Tách phân đoạn (Split Segment) */}
                    {onSplitCue && !isReadOnly && !isReviewed && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSplitCue(cue, cueSequenceNum);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-600 hover:text-amber-700 hover:bg-amber-500/10 transition-colors cursor-pointer min-h-[36px]"
                        title="Tách phân đoạn này thành 2 phân đoạn nhỏ hơn (Snap-to-token)"
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        <span>Tách câu</span>
                      </button>
                    )}

                    {/* Thêm phân đoạn ngay sau câu này */}
                    {onInsertAfter && !isReadOnly && !isReviewed && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInsertAfter(cue.id, cueSequenceNum);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors cursor-pointer min-h-[36px]"
                        title="Chèn thêm phân đoạn mới sau câu này"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Hiển thị nhãn Đã kiểm định khi video đang ở Processing và đã được kiểm định */}
                    {isReviewed && (
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#3d654a] dark:text-[#b5dec0] bg-[#5B8267]/15 dark:bg-[#5B8267]/25 border border-[#5B8267]/30 dark:border-[#7da78c]/45 select-none"
                        title="Đã xác nhận kiểm định – Không thể chỉnh sửa câu trong trạng thái Processing"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                        <span>Đã kiểm định</span>
                      </span>
                    )}

                    {/* Hiển thị nhãn Đã lưu trữ khi video bị archived */}
                    {isReadOnly && !isReviewed && (
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 select-none"
                        title="Video đã lưu trữ – Không thể chỉnh sửa câu"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>Đã lưu trữ</span>
                      </span>
                    )}

                    {/* Delete Cue - Cho phép xóa kể cả khi Processing */}
                    {!isReadOnly && !isReviewed && (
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
        <div className="px-3 py-2.5 sm:px-4 border-t border-slate-200/80 dark:border-slate-800 rounded-b-2xl bg-slate-50/70 dark:bg-[#111822]/80 shrink-0 flex items-center justify-between gap-2 flex-wrap text-xs select-none">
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
                        className={`min-w-[26px] h-[26px] px-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${p === currentPage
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
