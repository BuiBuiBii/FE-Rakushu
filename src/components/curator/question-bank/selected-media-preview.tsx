"use client";

import React, { useState, useRef } from "react";
import {
  Film,
  Headphones,
  Play,
  Pause,
  Clock,
  X,
  Sparkles,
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
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const startTime = mediaMetadata?.startTime ?? mediaMetadata?.start_time ?? 0;
  const endTime = mediaMetadata?.endTime ?? mediaMetadata?.end_time ?? 5;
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

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    const player = videoRef.current;

    if (isPlaying) {
      player.pause();
      setIsPlaying(false);
      return;
    }

    player.currentTime = startTime;
    player
      .play()
      .then(() => {
        setIsPlaying(true);
      })
      .catch((err) => {
        console.warn("Không thể phát media:", err);
      });

    const onTimeUpdate = () => {
      if (player.currentTime >= endTime) {
        player.pause();
        setIsPlaying(false);
        player.removeEventListener("timeupdate", onTimeUpdate);
      } else {
        const total = endTime - startTime;
        const current = Math.max(0, player.currentTime - startTime);
        setProgress(total > 0 ? (current / total) * 100 : 0);
      }
    };

    player.addEventListener("timeupdate", onTimeUpdate);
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
              {formatSec(startTime)} - {formatSec(endTime)}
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
                preload="metadata"
                playsInline
                className="w-full h-48 object-cover"
              />
              <div
                onClick={handleTogglePlay}
                className="absolute inset-0 bg-black/20 hover:bg-black/35 flex items-center justify-center transition-colors cursor-pointer"
              >
                <button
                  type="button"
                  className="w-12 h-12 rounded-full bg-[#5B8267] hover:bg-[#486751] text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Audio Player with Masked Video Frame */
            <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center gap-3">
              <video
                ref={videoRef}
                src={mediaUrl}
                preload="metadata"
                className="hidden"
              />

              <button
                type="button"
                onClick={handleTogglePlay}
                className="w-10 h-10 rounded-full bg-teal-500 hover:bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-md transition-transform hover:scale-105 cursor-pointer"
                title={isPlaying ? "Tạm dừng" : "Nghe thử âm thanh thoại"}
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-teal-400">
                  <Headphones className="w-3.5 h-3.5" />
                  <span>Audio luyện nghe chính tả</span>
                  <span className="text-[10px] font-normal text-slate-400">
                    (Khung hình video đã được che)
                  </span>
                </div>

                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-teal-400 transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="flex items-end gap-0.5 h-5 px-1.5 py-0.5 rounded bg-slate-800 shrink-0">
                {[40, 75, 55, 90, 60, 85, 45, 70].map((h, i) => (
                  <span
                    key={i}
                    style={{
                      height: isPlaying ? `${h}%` : "30%",
                      transition: "height 0.15s ease",
                      animationDelay: `${i * 0.1}s`,
                    }}
                    className={cn(
                      "w-1 rounded-full",
                      isPlaying ? "bg-teal-400 animate-pulse" : "bg-slate-600"
                    )}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1 pt-2">
            <span>Bắt đầu: {formatSec(startTime)}</span>
            <span>Kết thúc: {formatSec(endTime)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
