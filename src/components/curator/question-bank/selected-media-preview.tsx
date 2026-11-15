"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Film,
  Headphones,
  Play,
  Pause,
  Clock,
  X,
  Sparkles,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectedMediaPreviewProps {
  mediaType: "VIDEO" | "AUDIO";
  mediaUrl: string;
  mediaMetadata: any;
  onClear: () => void;
  onUseClozeSentence?: (cloze: string) => void;
}

export function SelectedMediaPreview({
  mediaType,
  mediaUrl,
  mediaMetadata,
  onClear,
  onUseClozeSentence,
}: SelectedMediaPreviewProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const resetTimerRef = useRef<NodeJS.Timeout | null>(null);

  const startTime = mediaMetadata?.startTime ?? mediaMetadata?.start_time ?? 0;
  const rawEndTime = mediaMetadata?.endTime ?? mediaMetadata?.end_time ?? 5;
  // Bổ sung đệm đuôi 0.45s để audio/video phát trọn vẹn ngữ âm cuối câu (tránh bị ngắt cụt như 「〜ですか」,「〜ますか」)
  const AUDIO_TAIL_PADDING = 0.45;
  const effectiveEndTime = rawEndTime + AUDIO_TAIL_PADDING;

  const videoTitle =
    mediaMetadata?.videoTitle ?? mediaMetadata?.video_title ?? "Video bài học";
  const clozeSentence =
    mediaMetadata?.clozeSentence ?? mediaMetadata?.cloze_sentence ?? "";
  const vietnameseSub =
    mediaMetadata?.vietnameseSub ?? mediaMetadata?.vietnamese_sub ?? "";

  const formatSec = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 100);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(ms).padStart(2, "0")}`;
  };

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const player = videoRef.current;

    if (player.currentTime >= effectiveEndTime || player.ended) {
      player.pause();
      setIsPlaying(false);
      setIsBuffering(false);
      setProgress(100);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        setProgress(0);
      }, 700);
      return;
    }

    const total = effectiveEndTime - startTime;
    const current = Math.max(0, player.currentTime - startTime);
    if (total > 0) {
      const pct = Math.min(100, Math.max(0, (current / total) * 100));
      setProgress(pct);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setIsBuffering(false);
    setProgress(100);
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => {
      setProgress(0);
    }, 700);
  };

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    const player = videoRef.current;

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    if (isPlaying || !player.paused) {
      player.pause();
      setIsPlaying(false);
      setIsBuffering(false);
      return;
    }

    // Nếu đã ở cuối hoặc quá effectiveEndTime thì tua lại từ startTime
    if (player.currentTime >= effectiveEndTime - 0.1 || player.currentTime < startTime) {
      player.currentTime = startTime;
      setProgress(0);
    }

    player
      .play()
      .then(() => {
        setIsPlaying(true);
      })
      .catch((err) => {
        console.warn("Không thể phát media:", err);
      });
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const target = startTime + ratio * (effectiveEndTime - startTime);
    videoRef.current.currentTime = target;
    setProgress(ratio * 100);
    if (!isPlaying) {
      videoRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border-2 border-[#5B8267]/40 dark:border-[#5B8267]/50 shadow-xs space-y-3">
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] text-xs font-bold">
              {mediaType === "VIDEO" ? (
                <>
                  <Film className="w-3.5 h-3.5" />
                  Video đã liên kết
                </>
              ) : (
                <>
                  <Headphones className="w-3.5 h-3.5" />
                  Audio đã liên kết (Ẩn khung hình)
                </>
              )}
            </span>

            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-mono font-medium">
              <Clock className="w-3 h-3 text-[#5B8267]" />
              {formatSec(startTime)} - {formatSec(rawEndTime)}
            </span>

            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate max-w-xs">
              {videoTitle}
            </span>
          </div>

          {clozeSentence && (
            <div className="space-y-1 pt-0.5">
              <p className="text-xs sm:text-sm font-japanese font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                {clozeSentence}
              </p>
              {onUseClozeSentence && (
                <button
                  type="button"
                  onClick={() => onUseClozeSentence(clozeSentence)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold text-[#5B8267] bg-[#5B8267]/10 hover:bg-[#5B8267]/20 transition-colors cursor-pointer"
                  title="Điền câu đục lỗ này vào ô nội dung câu hỏi"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Dùng làm đề bài câu hỏi</span>
                </button>
              )}
            </div>
          )}

          {vietnameseSub && (
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">
              &ldquo;{vietnameseSub}&rdquo;
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClear}
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer shrink-0"
          title="Gỡ đoạn video/audio này"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Media Player Box (Chỉ đơn giản để Curator xem/nghe thử) */}
      {mediaUrl && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          {mediaType === "VIDEO" ? (
            <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 max-h-52">
              <video
                ref={videoRef}
                src={mediaUrl}
                preload="auto"
                playsInline
                onWaiting={() => setIsBuffering(true)}
                onPlaying={() => setIsBuffering(false)}
                onCanPlay={() => setIsBuffering(false)}
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleEnded}
                className="w-full h-48 object-cover"
              />
              <div
                onClick={handleTogglePlay}
                className={cn(
                  "absolute inset-0 flex items-center justify-center transition-all duration-200 cursor-pointer",
                  isPlaying
                    ? "bg-black/15 opacity-0 hover:opacity-100 hover:bg-black/35"
                    : "bg-black/25 hover:bg-black/35 opacity-100"
                )}
              >
                <button
                  type="button"
                  className="w-12 h-12 rounded-full bg-[#5B8267] hover:bg-[#486751] text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer"
                >
                  {isBuffering ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>
              </div>

              {/* Thanh tiến trình phân đoạn video */}
              <div
                onClick={handleSeek}
                className="absolute bottom-0 inset-x-0 h-1.5 bg-black/40 overflow-hidden cursor-pointer"
                title="Click để tua phân đoạn video"
              >
                <div
                  className="h-full bg-[#5B8267] transition-all duration-100 ease-linear"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            /* Audio Player with Masked Video Frame */
            <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center gap-3.5">
              <video
                ref={videoRef}
                src={mediaUrl}
                preload="auto"
                playsInline
                aria-hidden="true"
                tabIndex={-1}
                onWaiting={() => setIsBuffering(true)}
                onPlaying={() => setIsBuffering(false)}
                onCanPlay={() => setIsBuffering(false)}
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleEnded}
                className="absolute -top-[9999px] -left-[9999px] w-1 h-1 opacity-0 pointer-events-none -z-50"
              />

              <button
                type="button"
                onClick={handleTogglePlay}
                className="w-10 h-10 rounded-full bg-teal-500 hover:bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-md transition-transform hover:scale-105 cursor-pointer"
                title={isBuffering ? "Đang tải dữ liệu âm thanh..." : isPlaying ? "Tạm dừng" : "Nghe thử âm thanh thoại"}
              >
                {isBuffering ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-teal-400">
                    <Headphones className="w-3.5 h-3.5" />
                    <span>Audio luyện nghe chính tả</span>
                    <span className="text-[10px] font-normal text-slate-400">
                      (Khung hình video đã được che)
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-medium text-teal-400/80">
                    {Math.round(progress)}%
                  </span>
                </div>

                <div
                  onClick={handleSeek}
                  className="w-full h-2 bg-slate-800 rounded-full overflow-hidden p-[1px] cursor-pointer group"
                  title="Click để tua audio"
                >
                  <div
                    className={cn(
                      "h-full bg-teal-400 rounded-full shadow-xs group-hover:bg-teal-300",
                      progress === 0 ? "transition-none" : "transition-all duration-150 ease-out"
                    )}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1 pt-2">
            <span>Bắt đầu: {formatSec(startTime)}</span>
            <span>Kết thúc: {formatSec(rawEndTime)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
