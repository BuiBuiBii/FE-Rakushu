"use client";

import React, { useState, useEffect } from "react";
import {
  Film,
  Sparkles,
  Clock,
  Check,
  Loader2,
  AlertCircle,
  ChevronDown,
  Layers,
  ChevronUp,
} from "lucide-react";
import { knowledgeMeaningApi } from "@/api/knowledge-meaning.api";
import { MeaningMediaContextDto } from "@/types/knowledge-meaning";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";
import { cn } from "@/lib/utils";

interface MeaningMediaContextPanelProps {
  meaningId?: string;
  selectedSegmentId?: string;
  targetWord?: string;
  mediaType: "VIDEO" | "AUDIO";
  onSelectContext: (ctx: MeaningMediaContextDto) => void;
  onOpenManualFallback?: () => void;
}

export function MeaningMediaContextPanel({
  meaningId,
  selectedSegmentId,
  targetWord,
  mediaType,
  onSelectContext,
  onOpenManualFallback,
}: MeaningMediaContextPanelProps) {
  const [contexts, setContexts] = useState<MeaningMediaContextDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!meaningId) {
      setContexts([]);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    knowledgeMeaningApi
      .getMeaningMediaContexts(meaningId, { maxCount: 20 })
      .then((items) => {
        if (!isMounted) return;
        setContexts(Array.isArray(items) ? items : []);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn("Lỗi khi tải media-contexts:", err);
        setError("Không thể tải danh sách đoạn video ngữ cảnh.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [meaningId]);

  const formatSec = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 100);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(ms).padStart(2, "0")}`;
  };

  if (!meaningId) {
    return (
      <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
        Hãy chọn 1 nghĩa từ vựng ở trên để hệ thống tự động tìm các đoạn video bài học tương ứng.
      </div>
    );
  }

  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Film className="w-4 h-4 text-[#5B8267] shrink-0" />
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
            Đoạn video bài học (API mới)
          </span>
        </div>
        {contexts.length > 0 && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] shrink-0">
            {contexts.length} đoạn khớp
          </span>
        )}
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
        Click chọn 1 đoạn để tự động điền toàn bộ câu hỏi và lời dịch sang cột bên trái:
      </p>

      {/* Loading */}
      {loading && (
        <div className="p-6 text-center space-y-2 bg-slate-50 dark:bg-slate-900/40 rounded-xl">
          <Loader2 className="w-5 h-5 animate-spin text-[#5B8267] mx-auto" />
          <p className="text-xs text-slate-500">Đang tìm các đoạn video có xuất hiện từ này...</p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{error}</span>
        </div>
      )}

      {/* List of Context Cards */}
      {!loading && contexts.length > 0 && (
        <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
          {contexts.map((ctx) => {
            const isSelected = selectedSegmentId === ctx.transcriptSegmentId;
            const titleInfo = formatVideoLessonTitle(ctx.videoTitle);

            return (
              <div
                key={ctx.transcriptSegmentId}
                onClick={() => onSelectContext(ctx)}
                className={cn(
                  "p-3 rounded-xl border transition-all cursor-pointer text-left space-y-1.5 group/ctx",
                  isSelected
                    ? "bg-[#5B8267]/10 border-[#5B8267] ring-1 ring-[#5B8267]/30 shadow-xs"
                    : "bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/50 hover:bg-[#5B8267]/5"
                )}
              >
                {/* Video Title & Time */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                    {titleInfo.displayTitle}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#5B8267]" />
                      {formatSec(ctx.startTime)} - {formatSec(ctx.endTime)}
                    </span>
                    {isSelected && (
                      <span className="w-4 h-4 rounded-full bg-[#5B8267] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Japanese Sentence (with cloze preview) */}
                <p className="text-xs font-japanese font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  {ctx.clozeSentence.includes("( ? )") ? (
                    <>
                      {ctx.clozeSentence.split("( ? )").map((part, i, arr) => (
                        <React.Fragment key={i}>
                          {part}
                          {i < arr.length - 1 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#5B8267]/20 text-[#5B8267] font-bold mx-0.5">
                              ( ? )
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </>
                  ) : (
                    ctx.clozeSentence
                  )}
                </p>

                {/* Translation */}
                {ctx.translatedSentence && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                    &ldquo;{ctx.translatedSentence}&rdquo;
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!loading && contexts.length === 0 && !error && (
        <div className="p-4 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-xs text-slate-500">
            Từ vựng này chưa xuất hiện trong các đoạn video bài học hiện có.
          </p>
          {onOpenManualFallback && (
            <button
              type="button"
              onClick={onOpenManualFallback}
              className="text-xs font-semibold text-[#5B8267] hover:underline cursor-pointer"
            >
              Chọn thủ công từ danh sách 15 bài học...
            </button>
          )}
        </div>
      )}
    </div>
  );
}
