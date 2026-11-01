"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Lightbulb,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Volume1,
  Languages,
  Flag,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function getYouTubeVideoId(url?: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i
  );
  return match ? match[1] : null;
}

export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface VideoPlayerProps {
  videoUrl?: string;
  thumbnail: string;
  currentTimeStr?: string;
  durationStr?: string;
  currentTime?: number;
  duration?: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onSeek?: (seconds: number) => void;
  isCinematic: boolean;
  onToggleCinematic: () => void;
  videoRef?: any;
  showTranslation?: boolean;
  onToggleTranslation?: () => void;
  onReportVideo?: () => void;
}

export function VideoPlayer({
  videoUrl,
  thumbnail,
  currentTimeStr,
  durationStr,
  currentTime: controlledCurrentTime,
  duration: controlledDuration,
  isPlaying,
  onTogglePlay,
  onTimeUpdate,
  onSeek,
  isCinematic,
  onToggleCinematic,
  videoRef: externalVideoRef,
  showTranslation = true,
  onToggleTranslation,
  onReportVideo,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoRef = externalVideoRef || localVideoRef;

  const [internalCurrentTime, setInternalCurrentTime] = useState<number>(0);
  const [internalDuration, setInternalDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<string>("1.0x");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [videoSrc, setVideoSrc] = useState<string>(videoUrl || "");
  const [hasErrorFallback, setHasErrorFallback] = useState<boolean>(false);

  // Sync videoUrl changes
  useEffect(() => {
    if (videoUrl !== undefined) {
      setVideoSrc(videoUrl);
      setHasErrorFallback(false);
    }
  }, [videoUrl]);

  const youtubeId = getYouTubeVideoId(videoSrc);

  const SPEEDS = ["0.75x", "1.0x", "1.25x", "1.5x", "2.0x"];

  const handleCycleSpeed = () => {
    const nextIndex = (SPEEDS.indexOf(playbackSpeed) + 1) % SPEEDS.length;
    const newSpeedStr = SPEEDS[nextIndex];
    setPlaybackSpeed(newSpeedStr);
    const speedVal = parseFloat(newSpeedStr.replace("x", ""));
    if (videoRef.current) {
      videoRef.current.playbackRate = speedVal;
    }
  };

  // Keep volume & muted state in sync with video element
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = isMuted ? 0 : volume;
      videoRef.current.muted = isMuted;
    }
  }, [volume, isMuted, videoRef]);

  // Sync play/pause with prop
  useEffect(() => {
    const el = videoRef.current;
    if (!el || youtubeId) return;

    if (isPlaying && el.paused) {
      el.play().catch(() => {});
    } else if (!isPlaying && !el.paused) {
      el.pause();
    }
  }, [isPlaying, youtubeId, videoRef]);

  // Handle Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handlePlayPauseClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onTogglePlay();
  };

  const handleVideoClick = () => {
    onTogglePlay();
  };

  const handleTimeUpdateInternal = () => {
    if (!videoRef.current) return;
    const cur = videoRef.current.currentTime;
    const dur = videoRef.current.duration || internalDuration || controlledDuration || 0;
    setInternalCurrentTime(cur);
    onTimeUpdate?.(cur, dur);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    const dur = videoRef.current.duration;
    if (dur && !isNaN(dur) && dur > 0) {
      setInternalDuration(dur);
    }
  };

  const handleVideoError = () => {
    if (!hasErrorFallback && videoSrc) {
      console.warn("Video failed to load from source:", videoSrc);
      setHasErrorFallback(true);
    }
  };

  const curTime = controlledCurrentTime ?? internalCurrentTime;
  const durTime = (controlledDuration && controlledDuration > 0)
    ? controlledDuration
    : (internalDuration > 0 ? internalDuration : 1);

  const progressPercent = Math.min(100, Math.max(0, (curTime / (durTime || 1)) * 100));

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetSeconds = clickRatio * durTime;

    if (videoRef.current) {
      videoRef.current.currentTime = targetSeconds;
    }
    setInternalCurrentTime(targetSeconds);
    onSeek?.(targetSeconds);
  };

  const handleSkip = (secondsDelta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const newTime = Math.max(0, Math.min(durTime, curTime + secondsDelta));
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
    }
    setInternalCurrentTime(newTime);
    onSeek?.(newTime);
  };

  const displayCurrentTime = currentTimeStr || formatTime(curTime);
  const displayDuration = durationStr || formatTime(durTime);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "relative w-full aspect-video rounded-2xl overflow-hidden group bg-black transition-all duration-300 flex-shrink-0 select-none",
        isCinematic
          ? "shadow-[0_20px_60px_rgba(0,0,0,0.85)] border border-gray-800 ring-1 ring-white/10"
          : "shadow-lg border border-gray-200 dark:border-gray-800"
      )}
    >
      {/* 1. Video Playback Element: YouTube iframe or HTML5 Video */}
      {youtubeId ? (
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?enablejsapi=1&autoplay=${isPlaying ? 1 : 0}&playsinline=1`}
          className="w-full h-full object-cover"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title="Learner Video Player"
        />
      ) : (
        <video
          ref={videoRef as any}
          src={videoSrc}
          poster={thumbnail}
          playsInline
          preload="metadata"
          onClick={handleVideoClick}
          onTimeUpdate={handleTimeUpdateInternal}
          onLoadedMetadata={handleLoadedMetadata}
          onError={handleVideoError}
          className="w-full h-full object-contain bg-black cursor-pointer select-none"
        />
      )}

      {/* 2. Glassmorphic Center Play/Pause Indicator (Shown when paused) */}
      {!youtubeId && (
        <button
          type="button"
          onClick={handlePlayPauseClick}
          className={cn(
            "absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center z-25 transition-all duration-300 cursor-pointer",
            "bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/40 shadow-[0_8px_32px_rgba(0,0,0,0.4)] text-white hover:scale-110 active:scale-95",
            isPlaying ? "opacity-0 pointer-events-none scale-90" : "opacity-100 scale-100"
          )}
          title={isPlaying ? "Tạm dừng" : "Phát video"}
        >
          <Play className="w-8 h-8 sm:w-9 sm:h-9 fill-white text-white ml-1 filter drop-shadow-md" />
        </button>
      )}

      {/* 3. Subtle Gradient Overlay for Control Bar */}
      <div
        className={cn(
          "absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent pointer-events-none z-20 transition-opacity duration-300",
          !isPlaying || isHovered ? "opacity-100" : "opacity-0"
        )}
      />

      {/* 4. Video Control Bar (Shown on Hover or when Paused) */}
      {!youtubeId && (
        <div
          className={cn(
            "absolute bottom-0 left-0 w-full z-30 p-3 sm:p-4 bg-gradient-to-t from-black/95 via-black/60 to-transparent flex flex-col gap-2 transition-opacity duration-300",
            !isPlaying || isHovered ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          {/* Progress Bar with Scrubber in Matcha green (#5B8267) */}
          <div
            onClick={handleScrub}
            className="relative h-2 hover:h-2.5 bg-white/25 rounded-full cursor-pointer group/progress transition-all duration-150"
            title="Tua đến vị trí"
          >
            {/* Filled Progress */}
            <div
              className="absolute top-0 left-0 h-full bg-[#5B8267] rounded-full shadow-[0_0_12px_rgba(91,130,103,0.8)]"
              style={{ width: `${progressPercent}%` }}
            />
            {/* Scrubber Knob */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -ml-2 w-4 h-4 bg-white rounded-full border-2 border-[#5B8267] shadow-md transition-transform group-hover/progress:scale-125"
              style={{ left: `${progressPercent}%` }}
            />
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-between text-white text-xs pt-1">
            {/* Left Controls: Play/Pause/Skip + Volume + Time */}
            <div className="flex items-center space-x-2 sm:space-x-3">
              {/* Skip Back 5s */}
              <button
                type="button"
                onClick={(e) => handleSkip(-5, e)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer"
                title="Lùi 5s"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>

              {/* Main Play/Pause Button */}
              <button
                type="button"
                onClick={handlePlayPauseClick}
                className="w-9 h-9 flex items-center justify-center rounded-full bg-[#5B8267] hover:bg-[#476852] text-white shadow-md transition-all transform hover:scale-105 active:scale-95 cursor-pointer"
                title={isPlaying ? "Tạm dừng" : "Phát"}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>

              {/* Skip Forward 5s */}
              <button
                type="button"
                onClick={(e) => handleSkip(5, e)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer"
                title="Tiến 5s"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>

              {/* Volume / Mute */}
              <div className="flex items-center group/volume space-x-1 pl-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMuted((prev) => !prev);
                  }}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer"
                  title={isMuted ? "Bật âm thanh" : "Tắt tiếng"}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-rose-300" />
                  ) : volume < 0.5 ? (
                    <Volume1 className="w-4 h-4 text-white" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-white" />
                  )}
                </button>

                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    const newVol = parseFloat(e.target.value);
                    setVolume(newVol);
                    if (isMuted && newVol > 0) setIsMuted(false);
                  }}
                  className="w-14 sm:w-16 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer accent-[#5B8267] opacity-0 group-hover/volume:opacity-100 transition-opacity duration-200"
                  title="Âm lượng"
                />
              </div>

              <div className="h-4 w-px bg-white/30 hidden sm:block" />

              {/* Timestamp */}
              <div className="text-[11px] font-mono text-white/90 select-none">
                {displayCurrentTime} / {displayDuration}
              </div>
            </div>

            {/* Right Controls: Lights Out + Subtitle Toggle + Speed + Fullscreen */}
            <div className="flex items-center space-x-1.5 sm:space-x-2.5">
              {/* Cinematic Lights Out Toggle Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCinematic();
                }}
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
                <span className="text-[11px] tracking-wider hidden sm:inline">
                  {isCinematic ? "Bật đèn" : "Lights Out"}
                </span>
              </button>

              {/* Subtitle Translation Toggle */}
              {onToggleTranslation && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleTranslation();
                  }}
                  className={cn(
                    "px-2 py-1 rounded-lg text-[10px] font-bold tracking-wider transition-colors flex items-center space-x-1 cursor-pointer border",
                    showTranslation
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                      : "bg-white/10 text-white/70 border-white/20 hover:text-white"
                  )}
                  title="Bật/Tắt dịch nghĩa tiếng Việt"
                >
                  <Languages className="w-3 h-3" />
                  <span className="hidden sm:inline">DỊCH</span>
                </button>
              )}

              <div className="h-4 w-px bg-white/30 hidden sm:block" />

              {/* Playback Speed Controller */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCycleSpeed();
                }}
                className="text-[11px] font-bold text-white/90 hover:text-white px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer select-none"
                title="Đổi tốc độ phát (0.75x, 1.0x, 1.25x, 1.5x, 2.0x)"
              >
                {playbackSpeed}
              </button>

              {/* Report Issue Flag Button */}
              {onReportVideo && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onReportVideo();
                  }}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 hover:text-rose-400 transition-colors cursor-pointer"
                  title="Báo cáo sự cố hoặc lỗi phụ đề video"
                >
                  <Flag className="w-4 h-4" />
                </button>
              )}

              {/* Fullscreen Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFullscreen();
                }}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 hover:text-white transition-colors cursor-pointer"
                title={isFullscreen ? "Thu nhỏ màn hình" : "Toàn màn hình"}
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4" />
                ) : (
                  <Maximize className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
