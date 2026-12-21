"use client";

import React, {
  useRef,
  useEffect,
  useState,
  useMemo,
  useImperativeHandle,
  forwardRef,
} from "react";
import {
  Video as VideoIcon,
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

export interface RoomVideoPlayToOptions {
  start?: number;
  muted?: boolean;
  pauseOnReach?: boolean;
}

export interface RoomVideoRef {
  seekTo: (timeSeconds: number) => void;
  playTo: (targetSeconds: number, options?: RoomVideoPlayToOptions) => Promise<boolean>;
  playSegment: (start: number, end: number) => Promise<void>;
  playUntil: (start: number, end: number) => void;
  play: () => void;
  pause: () => void;
  setMuted: (muted: boolean) => void;
  getCurrentTime: () => number;
}

interface RoomVideoSyncProps {
  video: VideoDetailDto | null;
  materialRange: { start: number; end: number } | null;
  autoSeek?: boolean;
  onAutoSeekChange?: (val: boolean) => void;
  onTimeUpdate?: (currentTime: number) => void;
  onPlaybackStopped?: () => void;
}

const SPEEDS = ["0.75x", "1.0x", "1.25x", "1.5x", "2.0x"];

export const RoomVideoSync = forwardRef<RoomVideoRef, RoomVideoSyncProps>(
  function RoomVideoSync(
    { video, materialRange, onTimeUpdate, onPlaybackStopped },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const segmentIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const stopAtTimeRef = useRef<number | null>(null);
    const pauseOnReachRef = useRef<boolean>(true);
    const playbackSessionIdRef = useRef<number>(0);
    const onSegmentCompleteRef = useRef<((completed: boolean) => void) | null>(null);
    const pendingBoundedRef = useRef<{
      start?: number;
      end: number;
      muted?: boolean;
      pauseOnReach?: boolean;
      onComplete?: (completed: boolean) => void;
    } | null>(null);

    const activeVideoSrc = useMemo(() => {
      if (!video) return "";
      const assets = video.mediaAssets || [];
      const bestAsset =
        assets.find(
          (a) =>
            /video/i.test(a.mediaType || "") ||
            /^video\//i.test(a.contentType || "")
        ) || assets[0];

      if (!bestAsset?.storageKey) return "";
      if (/^https?:\/\//i.test(bestAsset.storageKey)) {
        return bestAsset.storageKey;
      }
      const mediaBase = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "").replace(/\/+$/, "");
      return mediaBase
        ? `${mediaBase}/${bestAsset.storageKey.replace(/^\/+/, "")}`
        : "";
    }, [video]);

    // Player UI states matching VideoPlayer (/watch)
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [playbackSpeed, setPlaybackSpeed] = useState("1.0x");
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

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
      if (pendingBoundedRef.current) {
        const pending = pendingBoundedRef.current;
        pendingBoundedRef.current = null;
        startBoundedPlayback(
          pending.start,
          pending.end,
          pending.onComplete,
          pending.muted,
          pending.pauseOnReach
        );
        return;
      }
    };

    // Clip playback to active segment boundary or material end timestamp
    const handleTimeUpdate = () => {
      const el = videoRef.current;
      if (!el || el.seeking) return;
      const t = el.currentTime;
      setCurrentTime(t);

      if (stopAtTimeRef.current !== null && t >= stopAtTimeRef.current && !el.paused) {
        const stopAt = stopAtTimeRef.current;
        if (pauseOnReachRef.current) {
          el.pause();
          el.currentTime = stopAt;
          setCurrentTime(stopAt);
        }
        clearSegmentWatcher(true);
      } else if (materialRange && t >= materialRange.end && !el.paused && stopAtTimeRef.current === null) {
        el.pause();
        onPlaybackStopped?.();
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

    const clearSegmentWatcher = (completed = false) => {
      playbackSessionIdRef.current += 1;
      stopAtTimeRef.current = null;
      pauseOnReachRef.current = true;
      if (pendingBoundedRef.current) {
        const pendingDone = pendingBoundedRef.current.onComplete;
        pendingBoundedRef.current = null;
        pendingDone?.(completed);
      }
      if (segmentIntervalRef.current) {
        clearInterval(segmentIntervalRef.current);
        segmentIntervalRef.current = null;
      }
      const done = onSegmentCompleteRef.current;
      onSegmentCompleteRef.current = null;
      done?.(completed);
    };

    const startBoundedPlayback = (
      start: number | undefined,
      end: number,
      onComplete?: (completed: boolean) => void,
      mutedOverride?: boolean,
      pauseOnReach = true
    ) => {
      const el = videoRef.current;
      if (!el) {
        onComplete?.(false);
        return;
      }

      clearSegmentWatcher(false);
      if (el.readyState < 1) {
        pendingBoundedRef.current = {
          start,
          end,
          onComplete,
          muted: mutedOverride,
          pauseOnReach,
        };
        return;
      }

      if (typeof mutedOverride === "boolean") {
        setIsMuted(mutedOverride);
        el.muted = mutedOverride;
      }

      if (typeof start === "number") {
        if (Math.abs((el.currentTime || 0) - start) > 0.2) {
          el.currentTime = start;
          setCurrentTime(start);
          onTimeUpdate?.(start);
        }
      } else {
        const cur = el.currentTime || 0;
        if (cur >= end - 0.15) {
          if (pauseOnReach) {
            el.pause();
            if (Math.abs(cur - end) > 0.05) {
              el.currentTime = end;
              setCurrentTime(end);
              onTimeUpdate?.(end);
            }
          }
          onComplete?.(true);
          return;
        }
      }

      stopAtTimeRef.current = end;
      pauseOnReachRef.current = pauseOnReach;
      onSegmentCompleteRef.current = onComplete || null;
      const myPlaybackId = playbackSessionIdRef.current;
      let didFallbackMuted = false;

      const watchPlayback = () => {
        if (
          playbackSessionIdRef.current !== myPlaybackId ||
          stopAtTimeRef.current !== end
        ) {
          return;
        }
        if (segmentIntervalRef.current) {
          clearInterval(segmentIntervalRef.current);
          segmentIntervalRef.current = null;
        }
        segmentIntervalRef.current = setInterval(() => {
          if (
            playbackSessionIdRef.current !== myPlaybackId ||
            stopAtTimeRef.current !== end
          ) {
            if (segmentIntervalRef.current) {
              clearInterval(segmentIntervalRef.current);
              segmentIntervalRef.current = null;
            }
            return;
          }
          if (!el) {
            clearSegmentWatcher(false);
            return;
          }
          if (el.seeking) {
            return;
          }
          const reached = el.currentTime >= end || (el.ended && el.currentTime >= end - 0.5);
          if (reached) {
            if (pauseOnReach) {
              if (!el.paused) el.pause();
              el.currentTime = end;
              setCurrentTime(end);
              onTimeUpdate?.(end);
            }
            clearSegmentWatcher(true);
            return;
          }
          if (el.paused || el.ended) {
            if (!el.ended && !el.muted && !didFallbackMuted) {
              didFallbackMuted = true;
              el.muted = true;
              setIsMuted(true);
              el.play().catch(() => {
                if (playbackSessionIdRef.current !== myPlaybackId) return;
                clearSegmentWatcher(false);
              });
              return;
            }
            clearSegmentWatcher(false);
          }
        }, 30);
      };

      el.play()
        .then(watchPlayback)
        .catch(() => {
          if (playbackSessionIdRef.current !== myPlaybackId) return;
          // Dự phòng khi trình duyệt chặn autoplay có âm thanh: phát tắt tiếng để thanh video vẫn chạy tới mốc dừng
          didFallbackMuted = true;
          el.muted = true;
          setIsMuted(true);
          el.play()
            .then(watchPlayback)
            .catch(() => {
              if (playbackSessionIdRef.current !== myPlaybackId) return;
              clearSegmentWatcher(false);
            });
        });
    };

    useImperativeHandle(ref, () => ({
      seekTo: (timeSeconds: number) => {
        clearSegmentWatcher(false);
        if (videoRef.current) {
          videoRef.current.currentTime = timeSeconds;
          setCurrentTime(timeSeconds);
        }
      },
      playTo: (targetSeconds: number, options?: RoomVideoPlayToOptions) => {
        return new Promise<boolean>((resolve) => {
          startBoundedPlayback(
            options?.start,
            targetSeconds,
            resolve,
            options?.muted ?? false,
            options?.pauseOnReach ?? true
          );
        });
      },
      playSegment: (start: number, end: number) => {
        return new Promise<void>((resolve) => {
          startBoundedPlayback(start, end, () => resolve());
        });
      },
      playUntil: (start: number, end: number) => {
        startBoundedPlayback(start, end);
      },
      play: () => {
        videoRef.current?.play().catch(() => {});
      },
      pause: () => {
        clearSegmentWatcher();
        videoRef.current?.pause();
      },
      setMuted: (muted: boolean) => {
        setIsMuted(muted);
        if (videoRef.current) {
          videoRef.current.muted = muted;
        }
      },
      getCurrentTime: () => {
        return videoRef.current?.currentTime || 0;
      },
    }));

    const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

    return (
      <div className="w-full">
        {/* 16:9 Video Player capped to leave room for the ranking chart */}
        <div
          ref={containerRef}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={cn(
            "relative w-full aspect-video rounded-2xl overflow-hidden group bg-black shadow-lg border border-slate-200 dark:border-slate-800 select-none",
            !isFullscreen && "max-h-[42vh]"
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
                onPause={() => {
                  setIsPlaying(false);
                  if (stopAtTimeRef.current === null) {
                    onPlaybackStopped?.();
                  }
                }}
                onEnded={() => {
                  setIsPlaying(false);
                  onPlaybackStopped?.();
                }}
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                className={cn(
                  "w-full h-full bg-black cursor-pointer select-none",
                  isFullscreen ? "object-contain" : "object-cover"
                )}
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
            </div>
          )}
        </div>
      </div>
    );
  }
);
