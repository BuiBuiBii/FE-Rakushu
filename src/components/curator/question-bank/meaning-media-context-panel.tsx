"use client";

import React, { useState, useEffect } from "react";
import {
  Film,
  Sparkles,
  Clock,
  Check,
  Loader2,
  AlertCircle,
  Eye,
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
  onUseClozeSentence?: (cloze: string) => void;
}

export function MeaningMediaContextPanel({
  meaningId,
  selectedSegmentId,
  targetWord,
  mediaType,
  onSelectContext,
  onUseClozeSentence,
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
        const list = Array.isArray(items) ? items : [];
        setContexts(list);

        // Chỉ tự động chọn đoạn đầu tiên nếu câu hỏi CHƯA CÓ phân đoạn nào được chọn trước đó
        if (!selectedSegmentId && list.length > 0) {
          onSelectContext(list[0]);
        }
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
        Hãy chọn 1 nghĩa từ vựng ở trên để tìm các đoạn video bài học tương ứng.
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
            Đoạn video ngữ cảnh bài học
          </span>
        </div>
        {contexts.length > 0 && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] shrink-0">
            {contexts.length} đoạn khớp
          </span>
        )}
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
        {contexts.length > 1
          ? "Đã tự động chọn đoạn đầu tiên. Bạn có thể click chọn đoạn khác bên dưới nếu muốn thay đổi:"
          : "Đoạn video bài học có chứa từ vựng này (đã tự động liên kết và mở xem trước ở cột phải):"}
      </p>

      {/* Loading */}
      {loading && (
        <div className="p-6 text-center space-y-2 bg-slate-50 dark:bg-slate-900/40 rounded-xl">
          <Loader2 className="w-5 h-5 animate-spin text-[#5B8267] mx-auto" />
          <p className="text-xs text-slate-500">Đang tìm các đoạn video bài học...</p>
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
        <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
          {contexts.map((ctx) => {
            const isSelected = selectedSegmentId === ctx.transcriptSegmentId;
            const titleInfo = formatVideoLessonTitle(ctx.videoTitle);

            return (
              <div
                key={ctx.transcriptSegmentId}
                onClick={() => onSelectContext(ctx)}
                className={cn(
                  "p-3 rounded-xl border transition-all cursor-pointer text-left space-y-2 group/ctx",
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

                {/* Actions bottom row */}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#5B8267]">
                      <Eye className="w-3 h-3" />
                      Đang liên kết (Xem trước ở cột phải)
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 group-hover/ctx:text-[#5B8267] transition-colors">
                      Click để đổi sang đoạn này ➔
                    </span>
                  )}

                  {onUseClozeSentence && ctx.clozeSentence && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUseClozeSentence(ctx.clozeSentence);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold text-[#5B8267] bg-[#5B8267]/10 hover:bg-[#5B8267]/20 transition-colors cursor-pointer"
                      title="Dùng câu đục lỗ này làm đề bài câu hỏi"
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

      {/* Empty State */}
      {!loading && contexts.length === 0 && !error && (
        <div className="p-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-1.5 bg-slate-50/50 dark:bg-slate-900/30">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Từ vựng này chưa xuất hiện trong các đoạn video bài học có sẵn.
          </p>
          <p className="text-[11px] text-slate-400">
            Gợi ý: Hãy đổi sang dạng câu hỏi <strong>Văn bản (Text)</strong> như Trắc nghiệm hoặc Gõ phím ở bước 2.
          </p>
        </div>
      )}
    </div>
  );
}
