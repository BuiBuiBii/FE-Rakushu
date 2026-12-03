"use client";

import React, { useState, useEffect, useRef, useMemo, useId } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  AlertTriangle,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { StudioVideo, SubtitleCue, formatSecondsToTimestamp } from "./types";
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from "@/lib/youtube";

export interface CinemaPlayerController {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  setMuted: (muted: boolean) => void;
  setPlaybackRate: (rate: number) => void;
}

interface CinemaPlayerProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  playerControllerRef?: React.MutableRefObject<CinemaPlayerController | null>;
  video: StudioVideo;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  showSubtitleOverlay?: boolean;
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
  onToggleSubtitleOverlay?: () => void;
  onRefreshSource?: () => Promise<boolean>;
  onExternalTimeUpdate?: (timeSeconds: number) => void;
  onExternalDurationChange?: (durationSeconds: number) => void;
  onExternalPlayStateChange?: (playing: boolean) => void;
}

export function CinemaPlayer({
  videoRef,
  playerControllerRef,
  video,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  playbackRate,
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
  onRefreshSource,
  onExternalTimeUpdate,
  onExternalDurationChange,
  onExternalPlayStateChange,
}: CinemaPlayerProps) {
  const [hasError, setHasError] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);
  const [ytBuffering, setYtBuffering] = useState(false);
  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const [origin, setOrigin] = useState("");
  const autoRetryCountRef = useRef(0);
  const pendingResumeTimeRef = useRef<number | null>(null);
  const wasPlayingBeforeErrorRef = useRef(false);

  const sliderRef = useRef<HTMLDivElement | null>(null);
  const isScrubbingRef = useRef(false);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const ytWidgetId = useId();
  const ytReadyRef = useRef(false);
  const ytBufferingRef = useRef(false);
  const pendingYtPlayRef = useRef(false);
  const pendingYtSeekRef = useRef<number | null>(null);
  const pendingSeekGuardRef = useRef<{ target: number; expiresAt: number } | null>(null);
  const ytTimeAnchorRef = useRef<{ baseTime: number; updatedAt: number }>({
    baseTime: 0,
    updatedAt: 0,
  });

  const callbacksRef = useRef({
    onEnded,
    onExternalTimeUpdate,
    onExternalDurationChange,
    onExternalPlayStateChange,
  });
  callbacksRef.current = {
    onEnded,
    onExternalTimeUpdate,
    onExternalDurationChange,
    onExternalPlayStateChange,
  };

  const audioConfigRef = useRef({ volume, isMuted, playbackRate });
  audioConfigRef.current = { volume, isMuted, playbackRate };

  const playbackStateRef = useRef({ isPlaying, currentTime, duration, playbackRate });
  playbackStateRef.current = { isPlaying, currentTime, duration, playbackRate };

  const getCurrentYtEstimate = () => {
    const anchor = ytTimeAnchorRef.current;
    const { currentTime: curT, duration: dur, playbackRate: rate } = playbackStateRef.current;
    if (anchor.updatedAt > 0) {
      const elapsed = ((performance.now() - anchor.updatedAt) / 1000) * rate;
      const estimated = anchor.baseTime + elapsed;
      return dur > 0 ? Math.min(estimated, dur) : estimated;
    }
    return anchor.baseTime > 0 ? anchor.baseTime : curT || 0;
  };

  const youtubeVideoId = useMemo(
    () => extractYouTubeVideoId(video.src),
    [video.src]
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    setHasError(false);
    setIsRecovering(false);
    setYtBuffering(false);
    setScrubTime(null);
    isScrubbingRef.current = false;
    ytReadyRef.current = false;
    ytBufferingRef.current = false;
    pendingYtPlayRef.current = false;
    pendingYtSeekRef.current = null;
    pendingSeekGuardRef.current = null;
    ytTimeAnchorRef.current = { baseTime: 0, updatedAt: 0 };
  }, [video.src]);

  const sendYouTubeCommand = (func: string, args: unknown[] = []) => {
    const win = ytIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({
          event: "command",
          func,
          args,
          id: ytWidgetId,
          channel: "widget",
        }),
        "*"
      );
    } catch {
      // Bỏ qua lỗi cross-origin postMessage nếu iframe chưa sẵn sàng
    }
  };

  const sendYouTubeListening = () => {
    const win = ytIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({
          event: "listening",
          id: ytWidgetId,
          channel: "widget",
        }),
        "*"
      );
    } catch {
      // Bỏ qua lỗi cross-origin postMessage
    }
  };

  const disableYouTubeCaptions = () => {
    sendYouTubeCommand("unloadModule", ["captions"]);
    sendYouTubeCommand("unloadModule", ["cc"]);
  };

  // Expose unified controller cho HTML5 <video> hoặc YouTube iframe
  useEffect(() => {
    if (!playerControllerRef) return;

    if (youtubeVideoId) {
      playerControllerRef.current = {
        play: () => {
          sendYouTubeListening();
          disableYouTubeCaptions();
          ytTimeAnchorRef.current = {
            baseTime: getCurrentYtEstimate(),
            updatedAt: 0,
          };
          if (!ytReadyRef.current) {
            pendingYtPlayRef.current = true;
          }
          sendYouTubeCommand("playVideo");
        },
        pause: () => {
          pendingYtPlayRef.current = false;
          ytBufferingRef.current = false;
          setYtBuffering(false);
          ytTimeAnchorRef.current = {
            baseTime: getCurrentYtEstimate(),
            updatedAt: 0,
          };
          sendYouTubeCommand("pauseVideo");
        },
        seekTo: (seconds: number) => {
          pendingSeekGuardRef.current = {
            target: seconds,
            expiresAt: performance.now() + 900,
          };
          ytTimeAnchorRef.current = {
            baseTime: seconds,
            updatedAt: playbackStateRef.current.isPlaying && !ytBufferingRef.current
              ? performance.now()
              : 0,
          };
          if (!ytReadyRef.current) {
            pendingYtSeekRef.current = seconds;
          }
          sendYouTubeCommand("seekTo", [seconds, true]);
        },
        setVolume: (vol: number) => {
          const pct = Math.max(0, Math.min(100, Math.round(vol * 100)));
          sendYouTubeCommand("setVolume", [pct]);
          if (vol === 0) {
            sendYouTubeCommand("mute");
          } else {
            sendYouTubeCommand("unMute");
          }
        },
        setMuted: (muted: boolean) => {
          sendYouTubeCommand(muted ? "mute" : "unMute");
        },
        setPlaybackRate: (rate: number) => {
          ytTimeAnchorRef.current = {
            baseTime: getCurrentYtEstimate(),
            updatedAt: playbackStateRef.current.isPlaying && !ytBufferingRef.current
              ? performance.now()
              : 0,
          };
          sendYouTubeCommand("setPlaybackRate", [rate]);
        },
      };
    } else {
      playerControllerRef.current = {
        play: () => {
          void videoRef.current?.play().catch(() => {});
        },
        pause: () => {
          videoRef.current?.pause();
        },
        seekTo: (seconds: number) => {
          if (videoRef.current) {
            videoRef.current.currentTime = seconds;
          }
        },
        setVolume: (vol: number) => {
          if (videoRef.current) {
            videoRef.current.volume = vol;
            videoRef.current.muted = vol === 0;
          }
        },
        setMuted: (muted: boolean) => {
          if (videoRef.current) {
            videoRef.current.muted = muted;
          }
        },
        setPlaybackRate: (rate: number) => {
          if (videoRef.current) {
            videoRef.current.playbackRate = rate;
          }
        },
      };
    }

    return () => {
      if (playerControllerRef) {
        playerControllerRef.current = null;
      }
    };
  }, [youtubeVideoId, playerControllerRef, videoRef]);

  // Handshake listening định kỳ với YouTube iframe cho đến khi sẵn sàng
  useEffect(() => {
    if (!youtubeVideoId) return;
    const timer = window.setInterval(() => {
      if (ytReadyRef.current) {
        window.clearInterval(timer);
        return;
      }
      sendYouTubeListening();
    }, 300);

    return () => window.clearInterval(timer);
  }, [youtubeVideoId]);

  // Lắng nghe trạng thái, thời gian, thời lượng từ YouTube iframe
  useEffect(() => {
    if (!youtubeVideoId) return;

    const handleMessage = (event: MessageEvent) => {
      if (typeof event.data !== "string") return;
      if (
        !String(event.origin || "").includes("youtube.com") &&
        !String(event.origin || "").includes("youtube-nocookie.com")
      ) {
        return;
      }

      try {
        const parsed = JSON.parse(event.data);
        if (!parsed || typeof parsed !== "object") return;

        if (
          parsed.event === "onReady" ||
          parsed.event === "initialDelivery" ||
          parsed.event === "infoDelivery"
        ) {
          if (!ytReadyRef.current) {
            ytReadyRef.current = true;
            const cfg = audioConfigRef.current;
            sendYouTubeCommand("setVolume", [Math.max(0, Math.min(100, Math.round(cfg.volume * 100)))]);
            sendYouTubeCommand(cfg.isMuted || cfg.volume === 0 ? "mute" : "unMute");
            sendYouTubeCommand("setPlaybackRate", [cfg.playbackRate]);
            disableYouTubeCaptions();
            if (pendingYtSeekRef.current !== null) {
              const target = pendingYtSeekRef.current;
              pendingYtSeekRef.current = null;
              sendYouTubeCommand("seekTo", [target, true]);
            }
            if (pendingYtPlayRef.current) {
              pendingYtPlayRef.current = false;
              sendYouTubeCommand("playVideo");
            }
          }
        }

        if (parsed.event === "onReady" || parsed.event === "onApiChange") {
          disableYouTubeCaptions();
        }

        const info = parsed.info;
        if (!info || typeof info !== "object") return;

        if (typeof info.duration === "number" && info.duration > 0) {
          callbacksRef.current.onExternalDurationChange?.(info.duration);
        }

        if (typeof info.currentTime === "number") {
          const seekGuard = pendingSeekGuardRef.current;
          const isStaleSeekPacket =
            seekGuard !== null &&
            performance.now() < seekGuard.expiresAt &&
            Math.abs(info.currentTime - seekGuard.target) > 1.5;

          if (!isStaleSeekPacket) {
            if (seekGuard !== null) {
              pendingSeekGuardRef.current = null;
            }
            const shouldAdvance =
              typeof info.playerState === "number"
                ? info.playerState === 1
                : playbackStateRef.current.isPlaying && !ytBufferingRef.current;
            ytTimeAnchorRef.current = {
              baseTime: info.currentTime,
              updatedAt: shouldAdvance ? performance.now() : 0,
            };
            if (!isScrubbingRef.current) {
              callbacksRef.current.onExternalTimeUpdate?.(info.currentTime);
            }
          }
        }

        if (typeof info.playerState === "number") {
          if (info.playerState === 1) {
            ytBufferingRef.current = false;
            setYtBuffering(false);
            ytTimeAnchorRef.current = {
              baseTime:
                typeof info.currentTime === "number"
                  ? ytTimeAnchorRef.current.baseTime
                  : getCurrentYtEstimate(),
              updatedAt: performance.now(),
            };
            callbacksRef.current.onExternalPlayStateChange?.(true);
            disableYouTubeCaptions();
          } else if (info.playerState === 3) {
            ytBufferingRef.current = true;
            setYtBuffering(true);
            ytTimeAnchorRef.current = {
              baseTime: getCurrentYtEstimate(),
              updatedAt: 0,
            };
          } else if (info.playerState === 2) {
            ytBufferingRef.current = false;
            setYtBuffering(false);
            ytTimeAnchorRef.current = {
              baseTime: getCurrentYtEstimate(),
              updatedAt: 0,
            };
            callbacksRef.current.onExternalPlayStateChange?.(false);
          } else if (info.playerState === 0) {
            ytBufferingRef.current = false;
            setYtBuffering(false);
            ytTimeAnchorRef.current = {
              baseTime: playbackStateRef.current.duration || getCurrentYtEstimate(),
              updatedAt: 0,
            };
            callbacksRef.current.onExternalPlayStateChange?.(false);
            callbacksRef.current.onEnded();
          }
        }
      } catch {
        // Bỏ qua message không phải JSON
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [youtubeVideoId]);

  // Nội suy mượt mốc currentTime giữa các gói infoDelivery (~250ms) của YouTube để highlight câu và replay từng câu chính xác
  useEffect(() => {
    if (!youtubeVideoId || !isPlaying || ytBuffering) return;
    let rafId = 0;
    const step = () => {
      if (!isScrubbingRef.current) {
        const anchor = ytTimeAnchorRef.current;
        if (anchor.updatedAt > 0) {
          const elapsed = ((performance.now() - anchor.updatedAt) / 1000) * playbackRate;
          const estimated = anchor.baseTime + elapsed;
          const clamped = duration > 0 ? Math.min(estimated, duration) : estimated;
          callbacksRef.current.onExternalTimeUpdate?.(clamped);
        }
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [youtubeVideoId, isPlaying, ytBuffering, playbackRate, duration]);

  const ytEmbedUrl = useMemo(() => {
    if (!youtubeVideoId) return "";
    const params = new URLSearchParams({
      enablejsapi: "1",
      controls: "0",
      rel: "0",
      modestbranding: "1",
      iv_load_policy: "3",
      cc_load_policy: "0",
      disablekb: "1",
      fs: "0",
      playsinline: "1",
    });
    if (origin) {
      params.set("origin", origin);
    }
    return `https://www.youtube.com/embed/${youtubeVideoId}?${params.toString()}`;
  }, [youtubeVideoId, origin]);

  const triggerRefreshSource = async (resumeFromSec?: number, autoPlayAfter?: boolean) => {
    if (!onRefreshSource) {
      setIsRecovering(false);
      setHasError(true);
      return;
    }

    const prevSrc = video.src;
    if (resumeFromSec !== undefined && resumeFromSec > 0) {
      pendingResumeTimeRef.current = resumeFromSec;
    }
    if (autoPlayAfter !== undefined) {
      wasPlayingBeforeErrorRef.current = autoPlayAfter;
    }

    setIsRecovering(true);
    setHasError(false);
    const ok = await onRefreshSource();
    if (!ok) {
      setIsRecovering(false);
      setHasError(true);
      return;
    }

    // If URL stayed identical (e.g., transient network error), force <video> to reload
    if (videoRef.current && videoRef.current.currentSrc === prevSrc) {
      videoRef.current.load();
    }
  };

  return (
    <div className="relative rounded-2xl overflow-hidden bg-black border border-neutral-800 shadow-2xl group flex items-center justify-center aspect-video">
      {youtubeVideoId ? (
        <>
          {/* YouTube Iframe Embed (ẩn UI gốc của YouTube, điều khiển qua Custom Cinema Controls Bar bên dưới) */}
          <iframe
            ref={ytIframeRef}
            key={youtubeVideoId}
            src={ytEmbedUrl}
            title={video.title || "Trình phát video YouTube"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            onLoad={() => {
              sendYouTubeListening();
              sendYouTubeCommand("addEventListener", ["onStateChange"]);
              sendYouTubeCommand("addEventListener", ["onApiChange"]);
              disableYouTubeCaptions();
            }}
            className="w-full h-full border-0 pointer-events-none z-0"
          />

          {/* Lớp click trong suốt phủ lên iframe để Play/Pause mà không bật UI gốc của YouTube */}
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Tạm dừng video" : "Phát video"}
            className="absolute inset-0 z-10 w-full h-full cursor-pointer bg-transparent focus:outline-none"
          />

          {/* Lớp phủ khi chưa phát / tạm dừng / kết thúc: che khung More videos & nút liên kết gốc của YouTube */}
          {!isPlaying && !ytBuffering && (
            <div
              onClick={onTogglePlay}
              className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/75 cursor-pointer"
            >
              <img
                src={video.thumbnailUrl || getYouTubeThumbnailUrl(youtubeVideoId)}
                alt={video.title || "Video thumbnail"}
                className="absolute inset-0 w-full h-full object-cover opacity-50"
              />
              <div className="relative z-10 w-16 h-16 rounded-full bg-white/95 hover:bg-white text-slate-900 shadow-2xl flex items-center justify-center transition-transform group-hover:scale-105">
                <Play className="w-7 h-7 fill-slate-900 ml-0.5" />
              </div>
            </div>
          )}

          {ytBuffering && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/25">
              <div className="w-12 h-12 rounded-full bg-black/60 text-white flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            </div>
          )}
        </>
      ) : (
        /* HTML5 Video Element (z-0) */
        <video
          ref={videoRef}
          src={video.src}
          poster={video.thumbnailUrl}
          onTimeUpdate={onTimeUpdate}
          onLoadedMetadata={() => {
            autoRetryCountRef.current = 0;
            setHasError(false);
            setIsRecovering(false);
            if (pendingResumeTimeRef.current !== null && videoRef.current) {
              const targetTime = pendingResumeTimeRef.current;
              pendingResumeTimeRef.current = null;
              videoRef.current.currentTime = targetTime;
              if (wasPlayingBeforeErrorRef.current) {
                videoRef.current.play().catch(() => {});
              }
            }
            onLoadedMetadata();
          }}
          onError={(e) => {
            console.warn("[CinemaPlayer] Lỗi khi tải tệp video nguồn:", video.src, e);
            const resumeSec = e.currentTarget.currentTime || currentTime || 0;
            const shouldResumePlay = isPlaying;

            if (onRefreshSource && autoRetryCountRef.current < 2) {
              autoRetryCountRef.current += 1;
              void triggerRefreshSource(resumeSec, shouldResumePlay);
            } else {
              setIsRecovering(false);
              setHasError(true);
            }
          }}
          onPlay={onPlay}
          onPause={onPause}
          onEnded={onEnded}
          className="w-full h-full object-contain bg-black cursor-pointer z-0"
          onClick={onTogglePlay}
        />
      )}

      {/* Đang tự động làm mới đường dẫn video hết hạn */}
      {!youtubeVideoId && isRecovering && !hasError && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/75 backdrop-blur-xs p-6 text-center text-white select-none">
          <Loader2 className="w-8 h-8 animate-spin text-[#b5dec0] mb-2.5" />
          <p className="text-xs font-semibold text-slate-200">
            Đang làm mới đường dẫn video...
          </p>
        </div>
      )}

      {/* Thông báo lỗi khi video nguồn không thể phát trực tiếp */}
      {!youtubeVideoId && hasError && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/85 backdrop-blur-xs p-6 text-center text-white select-none">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-3">
            <AlertTriangle className="w-6 h-6 text-amber-400" />
          </div>
          <h4 className="text-sm font-bold text-slate-100 mb-1">
            Không thể tải video nguồn
          </h4>
          <p className="text-xs text-slate-400 max-w-md mb-4">
            Đường dẫn phát video có thể đã hết hạn hoặc kết nối bị gián đoạn.
          </p>
          {onRefreshSource && (
            <button
              type="button"
              onClick={() => {
                autoRetryCountRef.current = 0;
                void triggerRefreshSource(currentTime || 0, true);
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#476952] text-white shadow-sm transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tải lại video</span>
            </button>
          )}
        </div>
      )}

      {/* Custom Cinema Controls Bar (z-20) */}
      {(() => {
        const effectiveDuration =
          duration > 0 ? duration : video.durationSeconds > 0 ? video.durationSeconds : 0;
        const displayedTime = scrubTime !== null ? scrubTime : currentTime;
        const progressPct =
          effectiveDuration > 0
            ? Math.max(0, Math.min(100, (displayedTime / effectiveDuration) * 100))
            : 0;

        const computeSeekTimeFromClientX = (clientX: number) => {
          const el = sliderRef.current;
          if (!el || effectiveDuration <= 0) return 0;
          const rect = el.getBoundingClientRect();
          if (rect.width <= 0) return 0;
          const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
          return ratio * effectiveDuration;
        };

        return (
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-3 pt-6 flex flex-col gap-2">
            {/* Scrub Progress Bar */}
            <div
              ref={sliderRef}
              role="slider"
              aria-label="Thanh tiến trình video"
              aria-valuemin={0}
              aria-valuemax={effectiveDuration}
              aria-valuenow={displayedTime}
              className="relative h-1.5 w-full bg-neutral-700/80 hover:h-2.5 rounded-full cursor-pointer transition-[height] group/slider touch-none select-none"
              onPointerDown={(e) => {
                if (effectiveDuration <= 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                isScrubbingRef.current = true;
                const nextTime = computeSeekTimeFromClientX(e.clientX);
                setScrubTime(nextTime);
              }}
              onPointerMove={(e) => {
                if (!isScrubbingRef.current) return;
                const nextTime = computeSeekTimeFromClientX(e.clientX);
                setScrubTime(nextTime);
              }}
              onPointerUp={(e) => {
                if (!isScrubbingRef.current) return;
                isScrubbingRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                const nextTime = computeSeekTimeFromClientX(e.clientX);
                setScrubTime(null);
                onSeekTo(nextTime);
              }}
              onPointerCancel={(e) => {
                if (!isScrubbingRef.current) return;
                isScrubbingRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                setScrubTime(null);
              }}
            >
              <div
                className="absolute inset-y-0 left-0 bg-[#5B8267] rounded-full pointer-events-none"
                style={{ width: `${progressPct}%` }}
              />
              <div
                className={`absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow border-2 border-[#5B8267] pointer-events-none transition-opacity ${
                  scrubTime !== null ? "opacity-100" : "opacity-0 group-hover/slider:opacity-100"
                }`}
                style={{ left: `calc(${progressPct}% - 7px)` }}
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
                      : "bg-white/10 hover:bg-[#5B8267]/20 text-neutral-200 hover:text-[#b5dec0]"
                  }`}
                  title="Phát lại câu hiện tại 1 lần rồi dừng (R)"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Phát lại ↺ (1 lần)</span>
                </button>

                {/* Time indicator */}
                <span className="font-mono text-[11px] text-neutral-300 ml-1">
                  {formatSecondsToTimestamp(displayedTime)} / {formatSecondsToTimestamp(effectiveDuration)}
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
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
}
