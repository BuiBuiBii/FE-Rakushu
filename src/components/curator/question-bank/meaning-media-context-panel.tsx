"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Film,
  Sparkles,
  Clock,
  Check,
  Loader2,
  AlertCircle,
  Eye,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";
import { knowledgeMeaningApi } from "@/api/knowledge-meaning.api";
import { MeaningMediaContextDto } from "@/types/knowledge-meaning";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";
import { cn } from "@/lib/utils";

export interface SelectedMediaContextPreview {
  segmentId: string;
  videoId: string;
  videoTitle: string;
  videoUrl: string;
  startTime: number;
  endTime: number;
  originalSentence: string;
  clozeSentence: string;
  translatedSentence: string;
}

interface MeaningMediaContextPanelProps {
  meaningId?: string;
  selectedSegmentId?: string;
  initialVideoId?: string | null;
  initialVideoTitle?: string | null;
  targetWord?: string;
  mediaType: "VIDEO" | "AUDIO";
  onSelectContext: (ctx: SelectedMediaContextPreview) => void;
  onUseClozeSentence?: (cloze: string) => void;
}

interface SegmentItem {
  segmentId: string;
  videoId: string;
  videoTitle: string;
  videoUrl: string;
  startTime: number;
  endTime: number;
  originalSentence: string;
  clozeSentence: string;
  translatedSentence: string;
}

function buildClozeText(sentence: string, targetWord?: string): string {
  const trimmed = targetWord?.trim();
  if (!sentence || !trimmed || !sentence.includes(trimmed)) {
    return sentence;
  }
  const idx = sentence.indexOf(trimmed);
  return `${sentence.slice(0, idx)} ( ? ) ${sentence.slice(idx + trimmed.length)}`;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, sec || 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.floor((safe % 1) * 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(ms).padStart(2, "0")}`;
}

export function MeaningMediaContextPanel({
  meaningId,
  selectedSegmentId,
  initialVideoId,
  initialVideoTitle,
  targetWord,
  mediaType,
  onSelectContext,
  onUseClozeSentence,
}: MeaningMediaContextPanelProps) {
  const [matchedContexts, setMatchedContexts] = useState<MeaningMediaContextDto[]>([]);
  const [loadingMatched, setLoadingMatched] = useState(false);
  const [matchedError, setMatchedError] = useState<string | null>(null);

  const [activeVideo, setActiveVideo] = useState<{
    videoId: string;
    videoTitle: string;
  } | null>(null);

  const lastHydratedKeyRef = useRef<string>("");

  useEffect(() => {
    const key = `${meaningId || ""}::${initialVideoId || ""}`;
    if (initialVideoId && lastHydratedKeyRef.current !== key) {
      lastHydratedKeyRef.current = key;
      setActiveVideo({
        videoId: initialVideoId,
        videoTitle: initialVideoTitle || "Video đã liên kết",
      });
    }
  }, [meaningId, initialVideoId, initialVideoTitle]);

  useEffect(() => {
    setActiveVideo(
      initialVideoId
        ? { videoId: initialVideoId, videoTitle: initialVideoTitle || "Video đã liên kết" }
        : null
    );

    if (!meaningId) {
      setMatchedContexts([]);
      return;
    }

    let isMounted = true;
    setLoadingMatched(true);
    setMatchedError(null);

    knowledgeMeaningApi
      .getMeaningMediaContexts(meaningId, { maxCount: 200 })
      .then((items) => {
        if (!isMounted) return;
        setMatchedContexts(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (!isMounted) return;
        setMatchedError("Không thể tải danh sách video bài học khớp từ vựng.");
      })
      .finally(() => {
        if (isMounted) setLoadingMatched(false);
      });

    return () => {
      isMounted = false;
    };
  }, [meaningId]);

  const matchedVideos = useMemo(() => {
    const map = new Map<
      string,
      {
        videoId: string;
        videoTitle: string;
        videoUrl: string;
        segments: MeaningMediaContextDto[];
        seenSegmentIds: Set<string>;
      }
    >();

    for (const ctx of matchedContexts) {
      if (!ctx.videoId) continue;
      let group = map.get(ctx.videoId);
      if (!group) {
        group = {
          videoId: ctx.videoId,
          videoTitle: ctx.videoTitle,
          videoUrl: ctx.videoUrl,
          segments: [],
          seenSegmentIds: new Set<string>(),
        };
        map.set(ctx.videoId, group);
      }
      if (ctx.transcriptSegmentId && group.seenSegmentIds.has(ctx.transcriptSegmentId)) {
        continue;
      }
      if (ctx.transcriptSegmentId) {
        group.seenSegmentIds.add(ctx.transcriptSegmentId);
      }
      group.segments.push(ctx);
    }

    return Array.from(map.values()).map(({ seenSegmentIds: _seen, ...rest }) => rest);
  }, [matchedContexts]);

  const displayedSegments = useMemo<SegmentItem[]>(() => {
    if (!activeVideo) return [];
    const videoGroup = matchedVideos.find((v) => v.videoId === activeVideo.videoId);
    if (!videoGroup) return [];

    return videoGroup.segments.map((c) => ({
      segmentId: c.transcriptSegmentId,
      videoId: c.videoId,
      videoTitle: c.videoTitle,
      videoUrl: c.videoUrl,
      startTime: c.startTime,
      endTime: c.endTime,
      originalSentence: c.originalSentence,
      clozeSentence: c.clozeSentence || buildClozeText(c.originalSentence, targetWord),
      translatedSentence: c.translatedSentence || "",
    }));
  }, [activeVideo, matchedVideos, targetWord]);

  if (!meaningId) {
    return (
      <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
        Hãy chọn 1 nghĩa từ vựng ở trên để chọn video bài học.
      </div>
    );
  }

  // ── STEP 2: MATCHED SEGMENT LIST OF SELECTED VIDEO ──────────────────────────
  if (activeVideo) {
    const lessonInfo = formatVideoLessonTitle(activeVideo.videoTitle);

    return (
      <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <button
            type="button"
            onClick={() => setActiveVideo(null)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B8267] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Chọn video khác</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
              Bước 2/2 • Chọn câu thoại ({mediaType === "VIDEO" ? "Video" : "Audio"})
            </p>
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
              {lessonInfo.displayTitle}
            </h4>
          </div>
          {!loadingMatched && displayedSegments.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] shrink-0">
              {displayedSegments.length} câu khớp từ
            </span>
          )}
        </div>

        {loadingMatched && (
          <div className="p-6 text-center space-y-2 bg-slate-50 dark:bg-slate-900/40 rounded-xl">
            <Loader2 className="w-5 h-5 animate-spin text-[#5B8267] mx-auto" />
            <p className="text-xs text-slate-500">Đang tải các câu thoại khớp từ vựng...</p>
          </div>
        )}

        {!loadingMatched && matchedError && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{matchedError}</span>
          </div>
        )}

        {!loadingMatched && !matchedError && displayedSegments.length === 0 && (
          <div className="p-4 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Video hiện tại không có câu thoại nào khớp từ vựng này trong kho bài học hệ thống. Hãy nhấn &lsquo;Chọn video khác&rsquo; để chọn lại.
          </div>
        )}

        {!loadingMatched && !matchedError && displayedSegments.length > 0 && (
          <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
            {displayedSegments.map((seg) => {
              const isSelected = selectedSegmentId === seg.segmentId;
              return (
                <div
                  key={seg.segmentId}
                  onClick={() =>
                    onSelectContext({
                      segmentId: seg.segmentId,
                      videoId: seg.videoId,
                      videoTitle: seg.videoTitle,
                      videoUrl: seg.videoUrl,
                      startTime: seg.startTime,
                      endTime: seg.endTime,
                      originalSentence: seg.originalSentence,
                      clozeSentence: seg.clozeSentence,
                      translatedSentence: seg.translatedSentence,
                    })
                  }
                  className={cn(
                    "p-3 rounded-xl border transition-all cursor-pointer text-left space-y-2 group/ctx",
                    isSelected
                      ? "bg-[#5B8267]/10 border-[#5B8267] ring-1 ring-[#5B8267]/30 shadow-xs"
                      : "bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/50 hover:bg-[#5B8267]/5"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#5B8267]" />
                      {formatSec(seg.startTime)} - {formatSec(seg.endTime)}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-[#5B8267]/15 text-[#5B8267]">
                        Khớp từ vựng
                      </span>
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-[#5B8267] text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs font-japanese font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                    {seg.clozeSentence.includes("( ? )")
                      ? seg.clozeSentence.split("( ? )").map((part, i, arr) => (
                          <React.Fragment key={i}>
                            {part}
                            {i < arr.length - 1 && (
                              <span className="px-1.5 py-0.5 rounded bg-[#5B8267]/20 text-[#5B8267] font-bold mx-0.5">
                                ( ? )
                              </span>
                            )}
                          </React.Fragment>
                        ))
                      : seg.clozeSentence}
                  </p>

                  {seg.translatedSentence && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                      &ldquo;{seg.translatedSentence}&rdquo;
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#5B8267]">
                        <Eye className="w-3 h-3" />
                        Đang chọn (Xem trước ở cột phải)
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 group-hover/ctx:text-[#5B8267] transition-colors">
                        Click để chọn câu này ➔
                      </span>
                    )}

                    {onUseClozeSentence && seg.clozeSentence && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUseClozeSentence(seg.clozeSentence);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold text-[#5B8267] bg-[#5B8267]/10 hover:bg-[#5B8267]/20 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Dùng câu đục lỗ</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ── STEP 1: VIDEO LIST CONTAINING THE WORD ──────────────────────────────────
  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
      <div className="flex items-center gap-1.5 min-w-0">
        <Film className="w-4 h-4 text-[#5B8267] shrink-0" />
        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
          Bước 1/2 • Chọn Video bài học
        </span>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Chọn 1 video hệ thống bên dưới để mở danh sách các câu thoại chứa từ vựng:
      </p>

      {loadingMatched && (
        <div className="p-6 text-center space-y-2 bg-slate-50 dark:bg-slate-900/40 rounded-xl">
          <Loader2 className="w-5 h-5 animate-spin text-[#5B8267] mx-auto" />
          <p className="text-xs text-slate-500">Đang tìm các video bài học...</p>
        </div>
      )}

      {!loadingMatched && matchedError && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{matchedError}</span>
        </div>
      )}

      {!loadingMatched && !matchedError && matchedVideos.length > 0 && (
        <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
          {matchedVideos.map((v) => {
            const titleInfo = formatVideoLessonTitle(v.videoTitle);
            return (
              <button
                key={v.videoId}
                type="button"
                onClick={() => setActiveVideo({ videoId: v.videoId, videoTitle: v.videoTitle })}
                className="w-full p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 hover:border-[#5B8267] hover:bg-[#5B8267]/5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {titleInfo.displayTitle}
                  </p>
                  <p className="text-[10.5px] text-[#5B8267] font-semibold mt-0.5">
                    {v.segments.length} câu khớp từ vựng
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      )}

      {!loadingMatched && !matchedError && matchedVideos.length === 0 && (
        <div className="p-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Chưa tìm thấy video hệ thống nào chứa từ vựng này.
          </p>
        </div>
      )}
    </div>
  );
}
