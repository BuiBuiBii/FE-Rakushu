"use client";

import React, { useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Lightbulb,
  Maximize,
  Volume2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoPlayerProps {
  thumbnail: string;
  currentTimeStr?: string;
  durationStr?: string;
  progressPercent?: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  isCinematic: boolean;
  onToggleCinematic: () => void;
}

export function VideoPlayer({
  thumbnail,
  currentTimeStr = "05:34",
  durationStr = "16:12",
  progressPercent = 35,
  isPlaying,
  onTogglePlay,
  isCinematic,
  onToggleCinematic,
}: VideoPlayerProps) {
  const [playbackSpeed, setPlaybackSpeed] = useState<string>("1.0x");

  const SPEEDS = ["0.75x", "1.0x", "1.25x", "1.5x"];
  const handleCycleSpeed = () => {
    const nextIndex = (SPEEDS.indexOf(playbackSpeed) + 1) % SPEEDS.length;
    setPlaybackSpeed(SPEEDS[nextIndex]);
  };
  return (
    <div
      className={cn(
        "relative w-full max-w-5xl xl:max-w-6xl max-h-[58vh] mt-1.5 mx-auto aspect-video rounded-2xl overflow-hidden group bg-black transition-all duration-300 flex-shrink-0",
        isCinematic
          ? "shadow-[0_20px_60px_rgba(0,0,0,0.8)] border border-gray-800"
          : "shadow-lg border border-gray-200"
      )}
    >
      {/* Video Thumbnail / Mock Video Frame */}
      <img
        src={thumbnail}
        alt="Video playback frame"
        className="w-full h-full object-cover block select-none"
      />

      {/* Glassmorphic Center Play Button */}
      <button
        type="button"
        onClick={onTogglePlay}
        className={cn(
          "absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center z-25 transition-all duration-300",
          "bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/40 shadow-[0_8px_32px_rgba(0,0,0,0.4)] text-white hover:scale-110 active:scale-95",
          isPlaying ? "opacity-0 pointer-events-none scale-90" : "opacity-100 scale-100"
        )}
        title={isPlaying ? "Tạm dừng" : "Phát video"}
      >
        <Play className="w-8 h-8 sm:w-9 sm:h-9 fill-white text-white ml-1 filter drop-shadow-md" />
      </button>

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none z-20" />

      {/* Video Control Bar Overlay */}
      <div className="absolute bottom-0 left-0 w-full z-30 p-4 bg-gradient-to-t from-black/90 via-black/60 to-transparent flex flex-col gap-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        {/* Progress Bar with Scrubber in 🟢 Xanh matcha (#5B8267) */}
        <div className="relative h-1.5 hover:h-2 bg-white/30 rounded-full cursor-pointer group/progress transition-all">
          <div
            className="absolute top-0 left-0 h-full bg-[#5B8267] rounded-full shadow-[0_0_12px_rgba(91,130,103,0.6)]"
            style={{ width: `${progressPercent}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full border-2 border-[#5B8267] shadow-lg transition-transform group-hover/progress:scale-125"
            style={{ left: `${progressPercent}%` }}
          />
        </div>

        {/* Buttons Row */}
        <div className="flex items-center justify-between text-white">
          {/* Left Controls: Play/Pause/Skip + Time */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            <div className="flex items-center space-x-1.5">
              <button
                type="button"
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white"
                title="Lùi 5s"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                className="w-9 h-9 flex items-center justify-center rounded-full bg-[#5B8267] hover:bg-[#476852] text-white shadow-md transition-all transform hover:scale-105 active:scale-95"
                title={isPlaying ? "Tạm dừng" : "Phát"}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white"
                title="Tới 5s"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            </div>

            <div className="h-4 w-px bg-white/30 hidden sm:block" />

            <div className="text-[11px] font-mono text-white/90">
              {currentTimeStr} / {durationStr}
            </div>
          </div>

          {/* Right Controls: Lights Out + Subtitle Toggle + Speed */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Cinematic Lights Out Toggle Button */}
            <button
              type="button"
              onClick={onToggleCinematic}
              className={cn(
                "flex items-center space-x-1.5 px-2.5 py-1 rounded-lg border shadow-sm cursor-pointer backdrop-blur-sm transition-all select-none text-xs font-bold",
                isCinematic
                  ? "bg-amber-500/20 text-amber-300 border-amber-400/60 shadow-[0_0_15px_rgba(251,191,36,0.3)]"
                  : "bg-white/10 hover:bg-white/20 text-white border-white/20"
              )}
              title={isCinematic ? "Bật đèn (Thoát Lights Out)" : "Chế độ Lights Out (Tập trung)"}
            >
              <Lightbulb
                className={cn(
                  "w-3.5 h-3.5",
                  isCinematic ? "text-amber-300 fill-amber-300" : "text-amber-400"
                )}
              />
              <span className="text-[11px] tracking-wider">
                {isCinematic ? "Bật đèn" : "Lights Out"}
              </span>
            </button>

            {/* Translation Toggle */}
            <button
              type="button"
              className="hover:text-white text-white/80 transition-colors hidden sm:flex items-center space-x-1.5"
            >
              <span className="text-[10px] font-bold tracking-wider uppercase">Dịch</span>
              <div className="w-6 h-3 bg-white/30 rounded-full relative border border-white/40">
                <div className="absolute left-0.5 top-0.5 w-1.5 h-1.5 bg-white rounded-full" />
              </div>
            </button>

            <div className="h-4 w-px bg-white/30 hidden sm:block" />

            {/* Playback Speed Controller */}
            <button
              type="button"
              onClick={handleCycleSpeed}
              className="text-[11px] font-bold hover:text-white text-white/90 px-1.5 py-0.5 rounded hover:bg-white/20 transition-colors"
              title="Đổi tốc độ phát (0.75x, 1.0x, 1.25x, 1.5x)"
            >
              {playbackSpeed}
            </button>

            {/* Fullscreen icon */}
            <button
              type="button"
              className="p-1 rounded hover:bg-white/10 text-white/90 hover:text-white transition-colors"
              title="Toàn màn hình"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
