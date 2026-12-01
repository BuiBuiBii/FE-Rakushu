"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
  Repeat,
  Maximize,
  Minimize,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type FlashcardPlaybackSpeed = 0.75 | 1 | 1.25;

interface FlashcardCinemaPlayerProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  activeVideoUrl?: string;
  youtubeVideoId: string | null;
  replayNonce: number;
  hasRealVideo: boolean;
  videoTitle: string;
  videoThumbnail?: string;
  fallbackAlt: string;
  clipStartSec: number;
  clipEndSec: number;
  currentSec: number;
  progressPercent: number;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  playbackSpeed: FlashcardPlaybackSpeed;
  isLoopEnabled: boolean;
  onTogglePlay: () => void;
  onReplaySegment: () => void;
  onSkipBy: (deltaSeconds: number) => void;
  onCycleSpeed: () => void;
  onToggleLoop: () => void;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onPointerDownScrubber: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMoveScrubber: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUpScrubber: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerCancelScrubber: () => void;
  onLoadedMetadata: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  onTimeUpdate: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  onVideoEnded: () => void;
  onVideoPlay: () => void;
  onVideoPause: () => void;
  onVideoError: () => void;
}

function formatTimeMmSs(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const FlashcardCinemaPlayer: React.FC<FlashcardCinemaPlayerProps> = ({
  videoRef,
  activeVideoUrl,
  youtubeVideoId,
  replayNonce,
  hasRealVideo,
  videoTitle,
  videoThumbnail,
  fallbackAlt,
  clipStartSec,
  clipEndSec,
  currentSec,
  progressPercent,
  isPlaying,
  isMuted,
  volume,
  playbackSpeed,
  isLoopEnabled,
  onTogglePlay,
  onReplaySegment,
  onSkipBy,
  onCycleSpeed,
  onToggleLoop,
  onToggleMute,
  onVolumeChange,
  onPointerDownScrubber,
  onPointerMoveScrubber,
  onPointerUpScrubber,
  onPointerCancelScrubber,
  onLoadedMetadata,
  onTimeUpdate,
  onVideoEnded,
  onVideoPlay,
  onVideoPause,
  onVideoError,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  // Support Space/Arrow seek cleanly inside fullscreen without triggering page SRS shortcuts
  useEffect(() => {
    if (!isFullscreen) return;
    const handleFsKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        e.stopPropagation();
        onTogglePlay();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        onSkipBy(-2);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        onSkipBy(2);
      }
    };
    window.addEventListener("keydown", handleFsKeyDown, true);
    return () => window.removeEventListener("keydown", handleFsKeyDown, true);
  }, [isFullscreen, onTogglePlay, onSkipBy]);

  const handleToggleFullscreen = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.blur();
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleScrubberKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      e.stopPropagation();
      onSkipBy(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      e.stopPropagation();
      onSkipBy(1);
    } else if (e.code === "Space") {
      e.preventDefault();
      e.stopPropagation();
      onTogglePlay();
    }
  };

  const showControls = !isPlaying || isHovered;
  const clampedSec =
    clipEndSec > clipStartSec
      ? Math.min(clipEndSec, Math.max(clipStartSec, currentSec))
      : Math.max(clipStartSec, currentSec);
  const displayCurrent = formatTimeMmSs(clampedSec);
  const displayEnd = formatTimeMmSs(clipEndSec > clipStartSec ? clipEndSec : clipStartSec);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "relative w-full overflow-hidden group bg-slate-950 select-none",
        isFullscreen
          ? "h-full flex items-center justify-center rounded-none border-0"
          : "aspect-video rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800"
      )}
    >
      {/* 1. Video / Embed / Poster Canvas */}
      {youtubeVideoId ? (
        <>
          <div className="relative w-full h-full overflow-hidden bg-slate-950">
            <iframe
              key={`${youtubeVideoId}-${clipStartSec}-${replayNonce}-${isPlaying ? "play" : "pause"}`}
              src={`https://www.youtube.com/embed/${youtubeVideoId}?start=${Math.floor(
                clipStartSec
              )}&end=${Math.ceil(clipEndSec)}&autoplay=${
                isPlaying ? 1 : 0
              }&mute=${isMuted ? 1 : 0}&controls=0&modestbranding=1&rel=0&enablejsapi=1`}
              title={videoTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              className="w-full h-full border-0 pointer-events-none z-0"
            />
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePlay();
            }}
            aria-label={isPlaying ? "Tạm dừng video" : "Phát video"}
            className="absolute inset-0 z-10 w-full h-full cursor-pointer bg-transparent focus:outline-none"
          />
          {!isPlaying && videoThumbnail && (
            <div
              onClick={onTogglePlay}
              className="absolute inset-0 z-10 bg-slate-950 cursor-pointer"
            >
              <img
                src={videoThumbnail}
                alt={videoTitle}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-slate-950/25 pointer-events-none" />
            </div>
          )}
        </>
      ) : hasRealVideo ? (
        <video
          key={activeVideoUrl}
          ref={videoRef}
          src={activeVideoUrl}
          poster={videoThumbnail || undefined}
          preload="auto"
          muted={isMuted}
          playsInline
          disablePictureInPicture
          controlsList="nodownload noplaybackrate nofullscreen noremoteplayback"
          onContextMenu={(e) => e.preventDefault()}
          onClick={onTogglePlay}
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={onTimeUpdate}
          onEnded={onVideoEnded}
          onPlay={onVideoPlay}
          onPause={onVideoPause}
          onError={onVideoError}
          className="w-full h-full object-contain bg-slate-950 cursor-pointer select-none"
        />
      ) : videoThumbnail ? (
        <img
          src={videoThumbnail}
          alt={fallbackAlt}
          onClick={onTogglePlay}
          className="w-full h-full object-cover cursor-pointer select-none"
        />
      ) : (
        <div
          onClick={onTogglePlay}
          className="w-full h-full bg-slate-900 flex items-center justify-center text-xs text-slate-400 cursor-pointer"
        >
          Khung hình video tại {displayCurrent}
        </div>
      )}

      {/* 2. Glassmorphic Center Play Indicator (Watch / Shadowing / EmbeddedVideoClip standard) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          onTogglePlay();
        }}
        aria-label={isPlaying ? "Tạm dừng video" : "Phát video"}
        title={isPlaying ? "Tạm dừng" : "Phát video"}
        className={cn(
          "absolute inset-0 m-auto w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center z-20 cursor-pointer",
          "bg-slate-950/75 hover:bg-slate-900/90 backdrop-blur-md border border-white/30 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-white hover:scale-110 active:scale-95 transition-all duration-150",
          isPlaying ? "opacity-0 pointer-events-none scale-90" : "opacity-100 scale-100"
        )}
      >
        <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-white text-white ml-0.5 drop-shadow-md" />
      </button>

      {/* 3. Subtle Bottom Gradient Vignette */}
      <div
        className={cn(
          "absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-transparent pointer-events-none z-20 transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0"
        )}
      />

      {/* 4. Integrated 2-Row Bottom Control Bar (Matches Watch/VideoPlayer & RoomVideoSync) */}
      <div
        data-video-player-controls
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "absolute bottom-0 left-0 w-full z-30 px-2.5 sm:px-3.5 pb-2.5 sm:pb-3 pt-4 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent flex flex-col gap-1.5 sm:gap-2 transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        {/* Row 1: Full-width Matcha Scrubber (ergonomic vertical touch hit-area) */}
        <div
          role="slider"
          aria-label="Tua video"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressPercent)}
          tabIndex={0}
          onKeyDown={handleScrubberKeyDown}
          onPointerDown={onPointerDownScrubber}
          onPointerMove={onPointerMoveScrubber}
          onPointerUp={onPointerUpScrubber}
          onPointerCancel={onPointerCancelScrubber}
          onLostPointerCapture={onPointerCancelScrubber}
          className="relative py-2 -my-1.5 cursor-pointer group/progress touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7da78c] rounded-full"
          title="Kéo hoặc nhấp để tua đến vị trí"
        >
          <div className="relative h-1.5 sm:h-2 group-hover/progress:h-2.5 bg-white/25 rounded-full transition-all duration-150">
            <div
              className="absolute top-0 left-0 h-full bg-[#5B8267] rounded-full shadow-[0_0_12px_rgba(91,130,103,0.8)]"
              style={{ width: `${progressPercent}%` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 -ml-2 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-white rounded-full border-2 border-[#5B8267] shadow-md transition-transform group-hover/progress:scale-125 pointer-events-none"
              style={{ left: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Row 2: Action Row (Compact responsive fit from 375px mobile -> 1024px lg -> 1440px desktop) */}
        <div className="flex items-center justify-between text-white text-xs gap-1.5 min-w-0">
          {/* Left Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onReplaySegment();
              }}
              className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer shrink-0"
              title="Phát lại câu thoại từ đầu"
              aria-label="Phát lại câu thoại từ đầu"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePlay();
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full bg-[#5B8267] hover:bg-[#476852] text-white shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0"
              title={isPlaying ? "Tạm dừng" : "Phát"}
              aria-label={isPlaying ? "Tạm dừng" : "Phát"}
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onSkipBy(2);
              }}
              className="hidden sm:flex w-8 h-8 items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer shrink-0"
              title="Tiến 2s"
              aria-label="Tiến 2 giây"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>

            {/* Volume Mute + Hover/Focus Volume Slider */}
            <div className="flex items-center group/volume gap-1 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer"
                title={isMuted ? "Bật âm thanh" : "Tắt tiếng"}
                aria-label={isMuted ? "Bật âm thanh" : "Tắt tiếng"}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-300" />
                ) : volume < 0.5 ? (
                  <Volume1 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                )}
              </button>

              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className="hidden sm:block w-0 group-hover/volume:w-14 focus:w-14 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer accent-[#5B8267] opacity-0 group-hover/volume:opacity-100 focus:opacity-100 transition-all duration-200"
                title="Âm lượng"
                aria-label="Âm lượng"
              />
            </div>

            <div className="h-3.5 w-px bg-white/25 hidden xl:block" />

            <span className="text-[10.5px] sm:text-[11px] font-mono text-white/90 select-none tabular-nums whitespace-nowrap">
              {displayCurrent} / {displayEnd}
            </span>
          </div>

          {/* Right Controls: Speed + Loop + Fullscreen */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleSpeed();
              }}
              className="px-1.5 sm:px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[10.5px] sm:text-[11px] font-bold text-white transition-colors cursor-pointer tabular-nums"
              title="Đổi tốc độ phát"
            >
              {playbackSpeed.toFixed(2).replace(/\.00$/, ".0")}x
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleLoop();
              }}
              className={cn(
                "inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded-lg border text-[10.5px] sm:text-[11px] font-bold transition-colors cursor-pointer",
                isLoopEnabled
                  ? "bg-[#5B8267]/35 border-[#7da78c]/70 text-[#c7dccd]"
                  : "bg-white/10 hover:bg-white/20 border-white/20 text-white/85"
              )}
              title={isLoopEnabled ? "Tắt lặp lại đoạn thoại" : "Bật lặp lại đoạn thoại"}
              aria-label="Bật/Tắt lặp lại đoạn thoại"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{isLoopEnabled ? "Lặp" : "1 lần"}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer"
              title={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
              aria-label={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
            >
              {isFullscreen ? (
                <Minimize className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              ) : (
                <Maximize className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
