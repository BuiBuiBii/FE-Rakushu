"use client";

import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from "react";
import {
  Video as VideoIcon,
  Settings,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Volume1,
  Maximize,
  Minimize,
} from "lucide-react";
import { VideoDetailDto } from "@/types/video";
import { formatDuration } from "./room-utils";
import { cn } from "@/lib/utils";

export interface RoomVideoRef {
  seekTo: (timeSeconds: number) => void;
  playSegment: (start: number, end: number) => Promise<void>;
  pause: () => void;
  getCurrentTime: () => number;
}

interface RoomVideoSyncProps {
  video: VideoDetailDto | null;
  materialRange: { start: number; end: number } | null;
  autoSeek: boolean;
  onAutoSeekChange: (val: boolean) => void;
  onTimeUpdate?: (currentTime: number) => void;
}

const SPEEDS = ["0.75x", "1.0x", "1.25x", "1.5x", "2.0x"];

export const RoomVideoSync = forwardRef<RoomVideoRef, RoomVideoSyncProps>(
  function RoomVideoSync(
    { video, materialRange, autoSeek, onAutoSeekChange, onTimeUpdate },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const segmentIntervalRef = useRef<NodeJS.Timeout | null>(null);

    const [overrideUrl, setOverrideUrl] = useState("");
    const [activeVideoSrc, setActiveVideoSrc] = useState("");
    const [showOverride, setShowOverride] = useState(false);

    // Player UI states matching VideoPlayer (/watch)
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [playbackSpeed, setPlaybackSpeed] = useState("1.0x");
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    // Resolve initial video URL from mediaAssets
    useEffect(() => {
      if (!video) return;
      const assets = video.mediaAssets || [];
      const bestAsset =
        assets.find(
          (a) =>
            /video/i.test(a.mediaType || "") ||
            /^video\//i.test(a.contentType || "")
        ) || assets[0];

      if (bestAsset?.storageKey) {
        if (/^https?:\/\//i.test(bestAsset.storageKey)) {
          setActiveVideoSrc(bestAsset.storageKey);
        } else {
          const mediaBase = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "").replace(/\/+$/, "");
          if (mediaBase) {
            setActiveVideoSrc(`${mediaBase}/${bestAsset.storageKey.replace(/^\/+/, "")}`);
          }
        }
      }
    }, [video]);

    // Sync volume & mute
    useEffect(() => {
      if (videoRef.current) {
        videoRef.current.volume = isMuted ? 0 : volume;
        videoRef.current.muted = isMuted;
      }
    }, [volume, isMuted]);

    // Track fullscreen state
    useEffect(() => {
      const handleFsChange = () => {
        setIsFullscreen(Boolean(document.fullscreenElement));
      };
      document.addEventListener("fullscreenchange", handleFsChange);
      return () => document.removeEventListener("fullscreenchange", handleFsChange);
    }, []);

    // Cleanup segment interval on unmount
    useEffect(() => {
      return () => {
        if (segmentIntervalRef.current) {
          clearInterval(segmentIntervalRef.current);
        }
      };
    }, []);

    // Handle metadata load
    const handleLoadedMetadata = () => {
      const el = videoRef.current;
      if (!el) return;
      if (el.duration && !isNaN(el.duration) && el.duration > 0) {
        setDuration(el.duration);
      }
      if (materialRange && materialRange.start > 0) {
        el.currentTime = materialRange.start;
        setCurrentTime(materialRange.start);
      }
    };

    // Clip playback to material end timestamp
    const handleTimeUpdate = () => {
      const el = videoRef.current;
      if (!el) return;
      const t = el.currentTime;
      setCurrentTime(t);

      if (materialRange && t >= materialRange.end && !el.paused) {
        el.pause();
      }

      if (onTimeUpdate) {
        onTimeUpdate(t);
      }
    };

    const togglePlay = () => {
      const el = videoRef.current;
      if (!el || !activeVideoSrc) return;
      if (el.paused) {
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    };

    const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation();
      const el = videoRef.current;
      if (!el || !duration) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const targetSeconds = clickRatio * duration;
      el.currentTime = targetSeconds;
      setCurrentTime(targetSeconds);
      onTimeUpdate?.(targetSeconds);
    };

    const handleSkip = (delta: number, e: React.MouseEvent) => {
      e.stopPropagation();
      const el = videoRef.current;
      if (!el) return;
      const maxDur = duration || el.duration || 0;
      const target = Math.max(0, maxDur > 0 ? Math.min(maxDur, el.currentTime + delta) : el.currentTime + delta);
      el.currentTime = target;
      setCurrentTime(target);
      onTimeUpdate?.(target);
    };

    const handleCycleSpeed = (e: React.MouseEvent) => {
      e.stopPropagation();
      const nextIdx = (SPEEDS.indexOf(playbackSpeed) + 1) % SPEEDS.length;
      const nextStr = SPEEDS[nextIdx];
      setPlaybackSpeed(nextStr);
      if (videoRef.current) {
        videoRef.current.playbackRate = parseFloat(nextStr.replace("x", ""));
      }
    };

    const toggleFullscreen = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!containerRef.current) return;
      if (!document.fullscreenElement) {
        containerRef.current.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    };

    useImperativeHandle(ref, () => ({
      seekTo: (timeSeconds: number) => {
        if (videoRef.current) {
          videoRef.current.currentTime = timeSeconds;
          setCurrentTime(timeSeconds);
        }
      },
      playSegment: (start: number, end: number) => {
        return new Promise<void>((resolve) => {
          const el = videoRef.current;
          if (!el) {
            resolve();
            return;
          }

          if (segmentIntervalRef.current) {
            clearInterval(segmentIntervalRef.current);
          }

          el.currentTime = start;
          setCurrentTime(start);
          el.play()
            .then(() => {
              segmentIntervalRef.current = setInterval(() => {
                if (!el || el.currentTime >= end || el.paused || el.ended) {
                  if (segmentIntervalRef.current) clearInterval(segmentIntervalRef.current);
                  el?.pause();
                  resolve();
                }
              }, 60);
            })
            .catch(() => {
              resolve();
            });
        });
      },
      pause: () => {
        if (segmentIntervalRef.current) {
          clearInterval(segmentIntervalRef.current);
        }
        videoRef.current?.pause();
      },
      getCurrentTime: () => {
        return videoRef.current?.currentTime || 0;
      },
    }));

    const applyOverrideUrl = () => {
      if (overrideUrl.trim()) {
        setActiveVideoSrc(overrideUrl.trim());
        setShowOverride(false);
      }
    };

    const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

    return (
      <div className="w-full space-y-2.5">
        {/* 16:9 Video Player capped at half-screen height */}
        <div
          ref={containerRef}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={cn(
            "relative w-full aspect-video rounded-2xl overflow-hidden group bg-black shadow-lg border border-slate-200 dark:border-slate-800 select-none",
            !isFullscreen && "max-h-[46vh]"
          )}
        >
          {activeVideoSrc ? (
            <>
              <video
                ref={videoRef}
                src={activeVideoSrc}
                playsInline
                preload="metadata"
                onClick={togglePlay}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                className="w-full h-full object-contain bg-black cursor-pointer select-none"
              />

              {/* Glassmorphic Center Play Button (when paused) */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
                className={cn(
                  "absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center z-20 transition-all duration-300 cursor-pointer",
                  "bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/40 shadow-[0_8px_32px_rgba(0,0,0,0.4)] text-white hover:scale-110 active:scale-95",
                  isPlaying ? "opacity-0 pointer-events-none scale-90" : "opacity-100 scale-100"
                )}
                title={isPlaying ? "Tạm dừng" : "Phát video"}
              >
                <Play className="w-8 h-8 sm:w-9 sm:h-9 fill-white text-white ml-1 filter drop-shadow-md" />
              </button>

              {/* Subtle Bottom Gradient Overlay */}
              <div
                className={cn(
                  "absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none z-10 transition-opacity duration-300",
                  !isPlaying || isHovered ? "opacity-100" : "opacity-0"
                )}
              />

              {/* Custom Control Bar matching VideoPlayer */}
              <div
                className={cn(
                  "absolute bottom-0 left-0 w-full z-30 p-3 sm:p-4 bg-gradient-to-t from-black/95 via-black/60 to-transparent flex flex-col gap-2 transition-opacity duration-300",
                  !isPlaying || isHovered ? "opacity-100" : "opacity-0 pointer-events-none"
                )}
              >
                {/* Progress Bar in Matcha green (#5B8267) */}
                <div
                  onClick={handleScrub}
                  className="relative h-2 hover:h-2.5 bg-white/25 rounded-full cursor-pointer group/progress transition-all duration-150"
                  title="Tua đến vị trí"
                >
                  <div
                    className="absolute top-0 left-0 h-full bg-[#5B8267] rounded-full shadow-[0_0_12px_rgba(91,130,103,0.8)]"
                    style={{ width: `${progressPercent}%` }}
                  />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -ml-2 w-4 h-4 bg-white rounded-full border-2 border-[#5B8267] shadow-md transition-transform group-hover/progress:scale-125"
                    style={{ left: `${progressPercent}%` }}
                  />
                </div>

                {/* Action Row */}
                <div className="flex items-center justify-between text-white text-xs pt-1">
                  <div className="flex items-center space-x-2 sm:space-x-3">
                    <button
                      type="button"
                      onClick={(e) => handleSkip(-5, e)}
                      className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer"
                      title="Lùi 5s"
                    >
                      <SkipBack className="w-4 h-4 fill-current" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePlay();
                      }}
                      className="w-9 h-9 flex items-center justify-center rounded-full bg-[#5B8267] hover:bg-[#476852] text-white shadow-md transition-all transform hover:scale-105 active:scale-95 cursor-pointer"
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
                      onClick={(e) => handleSkip(5, e)}
                      className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer"
                      title="Tiến 5s"
                    >
                      <SkipForward className="w-4 h-4 fill-current" />
                    </button>

                    {/* Volume */}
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
                        onClick={(e) => e.stopPropagation()}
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

                    <div className="text-[11px] font-mono text-white/90 select-none">
                      {formatDuration(currentTime)} / {formatDuration(duration)}
                    </div>
                  </div>

                  {/* Right Controls: Speed + Fullscreen */}
                  <div className="flex items-center space-x-1.5 sm:space-x-2">
                    <button
                      type="button"
                      onClick={handleCycleSpeed}
                      className="text-[11px] font-bold text-white/90 hover:text-white px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer select-none"
                      title="Đổi tốc độ phát"
                    >
                      {playbackSpeed}
                    </button>

                    <button
                      type="button"
                      onClick={toggleFullscreen}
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
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <VideoIcon className="w-12 h-12 mx-auto mb-2 opacity-40" />
              <p className="text-xs sm:text-sm">Chưa có liên kết video trực tiếp.</p>
              <button
                type="button"
                onClick={() => setShowOverride(true)}
                className="mt-2 text-xs text-[#5B8267] hover:underline font-medium"
              >
                Nhập đường dẫn video thủ công
              </button>
            </div>
          )}
        </div>

        {/* Compact Control & Range Bar Below Player */}
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 shadow-sm text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2 text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                <VideoIcon className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>
                  {materialRange
                    ? `Đoạn trích luyện: ${formatDuration(materialRange.start)} – ${formatDuration(
                        materialRange.end
                      )}`
                    : "Toàn bộ video"}
                </span>
              </span>

              {video?.title && (
                <>
                  <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
                  <span className="truncate max-w-[260px] sm:max-w-sm text-slate-600 dark:text-slate-300 font-medium">
                    {video.title}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoSeek}
                  onChange={(e) => onAutoSeekChange(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-[#5B8267] focus:ring-[#5B8267]"
                />
                <span>Tự tua tới câu thoại</span>
              </label>

              <button
                type="button"
                onClick={() => setShowOverride(!showOverride)}
                className="p-1 rounded text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Cài đặt đường dẫn video"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {showOverride && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <input
                type="text"
                value={overrideUrl}
                onChange={(e) => setOverrideUrl(e.target.value)}
                placeholder="Dán link video trực tiếp (https://...)"
                className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
              />
              <button
                type="button"
                onClick={applyOverrideUrl}
                className="px-3 py-1 text-xs font-medium rounded-lg text-white bg-[#5B8267] hover:bg-[#476952] transition-colors"
              >
                Áp dụng
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
);
