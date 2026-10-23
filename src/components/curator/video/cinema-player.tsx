"use client";

import React from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  Subtitles,
} from "lucide-react";
import { StudioVideo, SubtitleCue, formatSecondsToTimestamp } from "./types";

interface CinemaPlayerProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  video: StudioVideo;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  showSubtitleOverlay: boolean;
  singleReplayCueId: string | null;
  activeCue?: SubtitleCue;
  onTogglePlay: () => void;
  onSeekTo: (seconds: number) => void;
  onTimeUpdate: () => void;
  onLoadedMetadata: () => void;
  onPlay: () => void;
  onPause: () => void;
  onEnded: () => void;
  onReplaySingle: (cue: SubtitleCue) => void;
  onToggleMute: () => void;
  onVolumeChange: (vol: number) => void;
  onChangePlaybackRate: (rate: number) => void;
  onToggleSubtitleOverlay: () => void;
}

export function CinemaPlayer({
  videoRef,
  video,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  playbackRate,
  showSubtitleOverlay,
  singleReplayCueId,
  activeCue,
  onTogglePlay,
  onSeekTo,
  onTimeUpdate,
  onLoadedMetadata,
  onPlay,
  onPause,
  onEnded,
  onReplaySingle,
  onToggleMute,
  onVolumeChange,
  onChangePlaybackRate,
  onToggleSubtitleOverlay,
}: CinemaPlayerProps) {
  return (
    <div className="relative rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-800 shadow-2xl group">
      {/* HTML5 Video Element (z-0) */}
      <video
        ref={videoRef}
        src={video.src}
        poster={video.thumbnailUrl}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={onLoadedMetadata}
        onError={() => {
          if (videoRef.current && !videoRef.current.src.includes("oceans.mp4")) {
            videoRef.current.src = "https://vjs.zencdn.net/v/oceans.mp4";
          }
        }}
        onPlay={onPlay}
        onPause={onPause}
        onEnded={onEnded}
        className="w-full aspect-video object-cover cursor-pointer z-0"
        onClick={onTogglePlay}
      />

      {/* Subtitle Overlay on Video (z-10) with Furigana (DESIGN.md line-height >= 2.0) */}
      {showSubtitleOverlay && activeCue && (
        <div className="absolute bottom-16 inset-x-4 z-10 flex flex-col items-center justify-center pointer-events-none">
          <div className="px-5 py-2.5 rounded-2xl bg-black/75 backdrop-blur-md border border-white/10 text-center max-w-xl shadow-2xl transition-all">
            <div
              className="font-japanese text-lg sm:text-xl font-bold text-white furigana-line"
              style={{ lineHeight: 2.2 }}
              dangerouslySetInnerHTML={{ __html: activeCue.furiganaHtml }}
            />
            <div className="text-xs sm:text-sm text-amber-200/90 font-medium mt-1">
              {activeCue.vietnameseMeaning}
            </div>
          </div>
        </div>
      )}

      {/* Custom Cinema Controls Bar (z-20) */}
      <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-3 pt-6 flex flex-col gap-2">
        {/* Scrub Progress Bar */}
        <div
          className="relative h-1.5 w-full bg-neutral-700/80 hover:h-2.5 rounded-full cursor-pointer transition-all group/slider"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickRatio = (e.clientX - rect.left) / rect.width;
            onSeekTo(clickRatio * duration);
          }}
        >
          <div
            className="absolute inset-y-0 left-0 bg-[#5B8267] rounded-full transition-all"
            style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow border-2 border-[#5B8267] opacity-0 group-hover/slider:opacity-100 transition-opacity"
            style={{ left: `calc(${(currentTime / (duration || 1)) * 100}% - 7px)` }}
          />
        </div>

        {/* Controls Action Row */}
        <div className="flex items-center justify-between text-white text-xs">
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Play / Pause (min 44px) */}
            <button
              type="button"
              onClick={onTogglePlay}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 text-white transition-colors"
              title={isPlaying ? "Tạm dừng (Space)" : "Phát (Space)"}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
            </button>

            {/* Skip -5s */}
            <button
              type="button"
              onClick={() => onSeekTo(currentTime - 5)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 text-neutral-300 hover:text-white transition-colors"
              title="Lùi 5s (J)"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            {/* Skip +5s */}
            <button
              type="button"
              onClick={() => onSeekTo(currentTime + 5)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 text-neutral-300 hover:text-white transition-colors"
              title="Tiến 5s (L)"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            {/* Single Replay Button per DESIGN.md */}
            <button
              type="button"
              onClick={() => {
                if (activeCue) onReplaySingle(activeCue);
              }}
              className={`min-h-[44px] px-3 flex items-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
                singleReplayCueId
                  ? "bg-[#5B8267] text-white"
                  : "bg-white/10 hover:bg-[#5B8267]/20 text-neutral-200 hover:text-[#7ba989]"
              }`}
              title="Phát lại câu hiện tại 1 lần rồi dừng (R)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Phát lại ↺ (1 lần)</span>
            </button>

            {/* Time indicator */}
            <span className="font-mono text-[11px] text-neutral-300 ml-1">
              {formatSecondsToTimestamp(currentTime)} / {formatSecondsToTimestamp(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            {/* Volume Control */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleMute}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 text-neutral-300 hover:text-white transition-colors"
                title="Bật/Tắt âm"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className="w-14 sm:w-18 accent-[#5B8267] h-1 rounded cursor-pointer"
              />
            </div>

            {/* Playback Rate Selector */}
            <div className="flex items-center rounded-lg bg-white/10 p-0.5 text-[11px]">
              {[0.75, 1.0, 1.25].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onChangePlaybackRate(rate)}
                  className={`px-1.5 py-1 rounded transition-colors ${
                    playbackRate === rate
                      ? "bg-[#5B8267] text-white font-bold"
                      : "text-neutral-300 hover:text-white"
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>

            {/* Toggle Subtitle Overlay */}
            <button
              type="button"
              onClick={onToggleSubtitleOverlay}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                showSubtitleOverlay ? "text-[#5B8267]" : "text-neutral-400 hover:text-white"
              }`}
              title="Bật/Tắt phụ đề trên video"
            >
              <Subtitles className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
