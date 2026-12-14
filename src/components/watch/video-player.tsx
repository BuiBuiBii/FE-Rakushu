"use client";

import React, { useState, useRef, useEffect, useMemo, useId } from "react";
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
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from "@/lib/youtube";

export interface VideoPlayerController {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  setMuted: (muted: boolean) => void;
  setPlaybackRate: (rate: number) => void;
}

export function getYouTubeVideoId(url?: string): string | null {
  return extractYouTubeVideoId(url);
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
  title?: string;
  thumbnail: string;
  currentTimeStr?: string;
  durationStr?: string;
  currentTime?: number;
  duration?: number;
  initialSeekTime?: number | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
  onSeek?: (seconds: number) => void;
  onPlayStateChange?: (playing: boolean) => void;
  onPlaybackRateChange?: (rate: number) => void;
  isCinematic: boolean;
  onToggleCinematic: () => void;
  videoRef?: any;
  playerControllerRef?: React.MutableRefObject<VideoPlayerController | null>;
  showTranslation?: boolean;
  onToggleTranslation?: () => void;
  hideOverlayChrome?: boolean;
  onReportVideo?: () => void;
  children?: React.ReactNode;
}

export function VideoPlayer({
  videoUrl,
  title,
  thumbnail,
  currentTimeStr,
  durationStr,
  currentTime: controlledCurrentTime,
  duration: controlledDuration,
  initialSeekTime,
  isPlaying,
  onTogglePlay,
  onTimeUpdate,
  onEnded,
  onSeek,
  onPlayStateChange,
  onPlaybackRateChange,
  isCinematic,
  onToggleCinematic,
  videoRef: externalVideoRef,
  playerControllerRef,
  showTranslation = true,
  onToggleTranslation,
  hideOverlayChrome = false,
  children,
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
  const [ytBuffering, setYtBuffering] = useState<boolean>(false);
  const [ytHasStarted, setYtHasStarted] = useState<boolean>(false);
  const [ytEnded, setYtEnded] = useState<boolean>(false);
  const [origin, setOrigin] = useState<string>("");

  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const ytWidgetId = useId();
  const ytReadyRef = useRef(false);
  const ytEndedRef = useRef(false);
  const pendingYtPlayRef = useRef(false);
  const pendingYtSeekRef = useRef<number | null>(null);
  const pendingHtmlSeekRef = useRef<number | null>(null);
  const prevVideoSrcRef = useRef<string>(videoUrl || "");
  const appliedInitialSeekKeyRef = useRef<string>("");
  const ytTimeAnchorRef = useRef<{ baseTime: number; updatedAt: number }>({
    baseTime: 0,
    updatedAt: 0,
  });
  const seekGuardRef = useRef<{ target: number; expiresAt: number } | null>(null);
  const playIntentGuardRef = useRef<{
    expectedPlaying: boolean;
    expiresAt: number;
  } | null>(null);
  const isScrubbingRef = useRef(false);
  const lastYtDragSeekAtRef = useRef(0);

  const markYtEnded = (ended: boolean) => {
    ytEndedRef.current = ended;
    setYtEnded(ended);
  };

  // Sync videoUrl changes
  useEffect(() => {
    if (videoUrl !== undefined) {
      setVideoSrc(videoUrl);
      setHasErrorFallback(false);
    }
  }, [videoUrl]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const youtubeId = useMemo(() => getYouTubeVideoId(videoSrc), [videoSrc]);

  useEffect(() => {
    const prevSrc = prevVideoSrcRef.current;
    prevVideoSrcRef.current = videoSrc;
    const isSwitchingBetweenRealVideos = prevSrc !== "" && prevSrc !== videoSrc;

    setYtBuffering(false);
    setYtHasStarted(false);
    markYtEnded(false);
    ytReadyRef.current = false;
    pendingYtPlayRef.current = false;
    seekGuardRef.current = null;
    playIntentGuardRef.current = null;

    // Chỉ xóa pending seek khi chuyển từ video này sang video khác;
    // không xóa khi vừa tải URL lần đầu ("" -> url) để tránh mất mốc ?t= hoặc Resume.
    if (isSwitchingBetweenRealVideos) {
      pendingYtSeekRef.current = null;
      pendingHtmlSeekRef.current = null;
      appliedInitialSeekKeyRef.current = "";
      ytTimeAnchorRef.current = { baseTime: 0, updatedAt: 0 };
    }
  }, [videoSrc]);

  const playbackRateNumber = useMemo(
    () => parseFloat(playbackSpeed.replace("x", "")) || 1.0,
    [playbackSpeed]
  );

  const audioConfigRef = useRef({
    volume,
    isMuted,
    playbackRate: playbackRateNumber,
  });
  audioConfigRef.current = {
    volume,
    isMuted,
    playbackRate: playbackRateNumber,
  };

  const durationRef = useRef(0);
  durationRef.current =
    controlledDuration && controlledDuration > 0
      ? controlledDuration
      : internalDuration > 0
        ? internalDuration
        : 0;

  const callbacksRef = useRef({
    onTimeUpdate,
    onEnded,
    onPlayStateChange,
    onPlaybackRateChange,
  });
  callbacksRef.current = {
    onTimeUpdate,
    onEnded,
    onPlayStateChange,
    onPlaybackRateChange,
  };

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

  const applyHtmlSeek = (targetSeconds: number) => {
    const safeTarget = Math.max(0, targetSeconds);
    const el = videoRef.current;
    if (el && el.readyState >= 1) {
      const dur = el.duration;
      const clamped =
        dur && !isNaN(dur) && isFinite(dur) && dur > 0
          ? Math.max(0, Math.min(dur, safeTarget))
          : safeTarget;
      pendingHtmlSeekRef.current = null;
      el.currentTime = clamped;
      setInternalCurrentTime(clamped);
      callbacksRef.current.onTimeUpdate?.(clamped, dur || durationRef.current);
    } else {
      pendingHtmlSeekRef.current = safeTarget;
      setInternalCurrentTime(safeTarget);
      callbacksRef.current.onTimeUpdate?.(safeTarget, durationRef.current);
    }
  };

  const flushPendingHtmlSeek = (): boolean => {
    const el = videoRef.current;
    if (!el || pendingHtmlSeekRef.current === null || el.readyState < 1) {
      return false;
    }
    const target = pendingHtmlSeekRef.current;
    pendingHtmlSeekRef.current = null;
    const dur = el.duration;
    const clamped =
      dur && !isNaN(dur) && isFinite(dur) && dur > 0
        ? Math.max(0, Math.min(dur, target))
        : Math.max(0, target);
    el.currentTime = clamped;
    setInternalCurrentTime(clamped);
    callbacksRef.current.onTimeUpdate?.(clamped, dur || durationRef.current);
    return true;
  };

  // Tự động áp dụng mốc thời gian khởi đầu (?t=...) sau khi videoSrc sẵn sàng (cả HTML5 và YouTube)
  useEffect(() => {
    if (!videoSrc || !initialSeekTime || isNaN(initialSeekTime) || initialSeekTime <= 0) {
      return;
    }
    const seekKey = `${videoSrc}::${initialSeekTime}`;
    if (appliedInitialSeekKeyRef.current === seekKey) {
      return;
    }
    appliedInitialSeekKeyRef.current = seekKey;

    if (youtubeId) {
      seekGuardRef.current = {
        target: initialSeekTime,
        expiresAt: performance.now() + 2000,
      };
      ytTimeAnchorRef.current = {
        baseTime: initialSeekTime,
        updatedAt: 0,
      };
      setInternalCurrentTime(initialSeekTime);
      callbacksRef.current.onTimeUpdate?.(initialSeekTime, durationRef.current);
      if (ytReadyRef.current) {
        sendYouTubeCommand("seekTo", [initialSeekTime, true]);
      } else {
        pendingYtSeekRef.current = initialSeekTime;
      }
    } else {
      applyHtmlSeek(initialSeekTime);
    }
  }, [videoSrc, initialSeekTime, youtubeId]);

  // Expose unified player controller cho cả HTML5 <video> và YouTube iframe
  useEffect(() => {
    if (!playerControllerRef) return;

    if (youtubeId) {
      playerControllerRef.current = {
        play: () => {
          setYtHasStarted(true);
          markYtEnded(false);
          playIntentGuardRef.current = {
            expectedPlaying: true,
            expiresAt: performance.now() + 3000,
          };
          sendYouTubeListening();
          disableYouTubeCaptions();
            // Cho phép bật tiếng lại sau khi YouTube tự mute để autoplay.
            const cfg = audioConfigRef.current;
            sendYouTubeCommand("setVolume", [
              Math.max(0, Math.min(100, Math.round(cfg.volume * 100))),
            ]);
            sendYouTubeCommand(cfg.isMuted || cfg.volume === 0 ? "mute" : "unMute");
          if (!ytReadyRef.current) {
            pendingYtPlayRef.current = true;
          } else if (pendingYtSeekRef.current !== null) {
            const target = pendingYtSeekRef.current;
            pendingYtSeekRef.current = null;
            sendYouTubeCommand("seekTo", [target, true]);
          } else if (ytEndedRef.current) {
            ytTimeAnchorRef.current = {
              baseTime: 0,
              updatedAt: performance.now(),
            };
            setInternalCurrentTime(0);
            sendYouTubeCommand("seekTo", [0, true]);
          }
          sendYouTubeCommand("playVideo");
        },
        pause: () => {
          pendingYtPlayRef.current = false;
          setYtBuffering(false);
          playIntentGuardRef.current = {
            expectedPlaying: false,
            expiresAt: performance.now() + 600,
          };
          sendYouTubeCommand("pauseVideo");
        },
        seekTo: (seconds: number) => {
          setYtHasStarted(true);
          markYtEnded(false);
          seekGuardRef.current = {
            target: seconds,
            expiresAt: performance.now() + 1500,
          };
          ytTimeAnchorRef.current = {
            baseTime: seconds,
            updatedAt: performance.now(),
          };
          setInternalCurrentTime(seconds);
          if (!ytReadyRef.current) {
            pendingYtSeekRef.current = seconds;
          }
          sendYouTubeCommand("seekTo", [seconds, true]);
        },
        setVolume: (vol: number) => {
          setVolume(vol);
          setIsMuted(vol === 0);
          const pct = Math.max(0, Math.min(100, Math.round(vol * 100)));
          sendYouTubeCommand("setVolume", [pct]);
          sendYouTubeCommand(vol === 0 ? "mute" : "unMute");
        },
        setMuted: (muted: boolean) => {
          setIsMuted(muted);
          sendYouTubeCommand(muted ? "mute" : "unMute");
        },
        setPlaybackRate: (rate: number) => {
          setPlaybackSpeed(`${rate}x`);
          sendYouTubeCommand("setPlaybackRate", [rate]);
          callbacksRef.current.onPlaybackRateChange?.(rate);
        },
      };
    } else {
      playerControllerRef.current = {
        play: () => {
          flushPendingHtmlSeek();
          if (videoRef.current?.ended) {
            videoRef.current.currentTime = 0;
          }
          void videoRef.current?.play().catch(() => {});
        },
        pause: () => {
          videoRef.current?.pause();
        },
        seekTo: (seconds: number) => {
          applyHtmlSeek(seconds);
        },
        setVolume: (vol: number) => {
          setVolume(vol);
          setIsMuted(vol === 0);
          if (videoRef.current) {
            videoRef.current.volume = vol;
            videoRef.current.muted = vol === 0;
          }
        },
        setMuted: (muted: boolean) => {
          setIsMuted(muted);
          if (videoRef.current) {
            videoRef.current.muted = muted;
          }
        },
        setPlaybackRate: (rate: number) => {
          setPlaybackSpeed(`${rate}x`);
          if (videoRef.current) {
            videoRef.current.playbackRate = rate;
          }
          callbacksRef.current.onPlaybackRateChange?.(rate);
        },
      };
    }

    return () => {
      if (playerControllerRef) {
        playerControllerRef.current = null;
      }
    };
  }, [youtubeId, playerControllerRef, videoRef]);

  // Handshake listening định kỳ với YouTube iframe cho đến khi sẵn sàng
  useEffect(() => {
    if (!youtubeId) return;
    const timer = window.setInterval(() => {
      if (ytReadyRef.current) {
        window.clearInterval(timer);
        return;
      }
      sendYouTubeListening();
    }, 300);

    return () => window.clearInterval(timer);
  }, [youtubeId]);

  // Lắng nghe trạng thái, thời gian, thời lượng từ YouTube iframe
  useEffect(() => {
    if (!youtubeId) return;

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
            sendYouTubeCommand("setVolume", [
              Math.max(0, Math.min(100, Math.round(cfg.volume * 100))),
            ]);
            sendYouTubeCommand(
              cfg.isMuted || cfg.volume === 0 ? "mute" : "unMute"
            );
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
          durationRef.current = info.duration;
          setInternalDuration(info.duration);
        }

        if (typeof info.currentTime === "number") {
          const guard = seekGuardRef.current;
          const isStaleSeekPacket =
            guard &&
            performance.now() < guard.expiresAt &&
            Math.abs(info.currentTime - guard.target) > 2.5;

          if (guard && !isStaleSeekPacket) {
            seekGuardRef.current = null;
          }

          if (!isStaleSeekPacket && !isScrubbingRef.current) {
            ytTimeAnchorRef.current = {
              baseTime: info.currentTime,
              updatedAt: performance.now(),
            };
            setInternalCurrentTime(info.currentTime);
            callbacksRef.current.onTimeUpdate?.(
              info.currentTime,
              durationRef.current
            );
          }
        }

        if (typeof info.playerState === "number") {
          const intentGuard = playIntentGuardRef.current;
          const guardActive =
            intentGuard && performance.now() < intentGuard.expiresAt;

          if (info.playerState === 1) {
            if (guardActive && !intentGuard.expectedPlaying) {
              return;
            }
            playIntentGuardRef.current = null;
            setYtBuffering(false);
            setYtHasStarted(true);
            markYtEnded(false);
            callbacksRef.current.onPlayStateChange?.(true);
            disableYouTubeCaptions();
          } else if (info.playerState === 3) {
            setYtBuffering(true);
            setYtHasStarted(true);
            markYtEnded(false);
          } else if (info.playerState === 2) {
            if (guardActive && intentGuard.expectedPlaying) {
              return;
            }
            playIntentGuardRef.current = null;
            setYtBuffering(false);
            setYtHasStarted(true);
            callbacksRef.current.onPlayStateChange?.(false);
          } else if (info.playerState === 0) {
            // Bỏ qua event ENDED cũ đến trễ sau khi người dùng vừa tua
            // (ví dụ bấm vào một phụ đề sau khi video đã chạy hết).
            const seekGuard = seekGuardRef.current;
            if (seekGuard && performance.now() < seekGuard.expiresAt) {
              return;
            }
            // Khi đang restart, event ENDED cũ không được phép tắt lại
            // trạng thái phát ngay sau lệnh playVideo.
            if (guardActive && intentGuard.expectedPlaying) {
              return;
            }
            playIntentGuardRef.current = null;
            setYtBuffering(false);
            markYtEnded(true);
            callbacksRef.current.onPlayStateChange?.(false);
            callbacksRef.current.onEnded?.();
          }
        }
      } catch {
        // Bỏ qua message không phải JSON
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [youtubeId]);

  // Nội suy mượt mốc currentTime giữa các gói infoDelivery (~250ms) của YouTube để highlight phụ đề chính xác
  useEffect(() => {
    if (!youtubeId || !isPlaying || ytBuffering) return;
    let rafId = 0;
    const step = () => {
      const anchor = ytTimeAnchorRef.current;
      if (anchor.updatedAt > 0) {
        const elapsed =
          ((performance.now() - anchor.updatedAt) / 1000) * playbackRateNumber;
        const estimated = anchor.baseTime + elapsed;
        const maxDur = durationRef.current;
        const clamped = maxDur > 0 ? Math.min(estimated, maxDur) : estimated;
        setInternalCurrentTime(clamped);
        callbacksRef.current.onTimeUpdate?.(clamped, maxDur);
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [youtubeId, isPlaying, ytBuffering, playbackRateNumber]);

  const ytEmbedUrl = useMemo(() => {
    if (!youtubeId) return "";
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
    if (initialSeekTime && !isNaN(initialSeekTime) && initialSeekTime > 0) {
      params.set("start", String(Math.floor(initialSeekTime)));
    }
    return `https://www.youtube.com/embed/${youtubeId}?${params.toString()}`;
  }, [youtubeId, origin, initialSeekTime]);

  const SPEEDS = ["0.75x", "1.0x", "1.25x", "1.5x", "2.0x"];

  const handleCycleSpeed = () => {
    const nextIndex = (SPEEDS.indexOf(playbackSpeed) + 1) % SPEEDS.length;
    const newSpeedStr = SPEEDS[nextIndex];
    setPlaybackSpeed(newSpeedStr);
    const speedVal = parseFloat(newSpeedStr.replace("x", ""));
    if (youtubeId) {
      sendYouTubeCommand("setPlaybackRate", [speedVal]);
    } else if (videoRef.current) {
      videoRef.current.playbackRate = speedVal;
    }
    callbacksRef.current.onPlaybackRateChange?.(speedVal);
  };

  // Keep volume & muted state in sync with HTML5 video or YouTube iframe
  useEffect(() => {
    if (youtubeId) {
      const pct = Math.max(0, Math.min(100, Math.round(volume * 100)));
      sendYouTubeCommand("setVolume", [pct]);
      sendYouTubeCommand(isMuted || volume === 0 ? "mute" : "unMute");
    } else if (videoRef.current) {
      videoRef.current.volume = isMuted ? 0 : volume;
      videoRef.current.muted = isMuted;
    }
  }, [volume, isMuted, youtubeId, videoRef]);

  // Sync play/pause with prop (cho cả HTML5 <video> và YouTube iframe)
  useEffect(() => {
    if (youtubeId) {
      playIntentGuardRef.current = {
        expectedPlaying: isPlaying,
        expiresAt: performance.now() + 3000,
      };
      if (isPlaying) {
        setYtHasStarted(true);
        markYtEnded(false);
        sendYouTubeListening();
        disableYouTubeCaptions();
        if (!ytReadyRef.current) {
          pendingYtPlayRef.current = true;
        }
        sendYouTubeCommand("playVideo");
      } else {
        pendingYtPlayRef.current = false;
        sendYouTubeCommand("pauseVideo");
      }
      return;
    }

    const el = videoRef.current;
    if (!el) return;

    if (isPlaying && el.paused) {
      flushPendingHtmlSeek();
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
    if (pendingHtmlSeekRef.current !== null) {
      flushPendingHtmlSeek();
      return;
    }
    const cur = videoRef.current.currentTime;
    const dur =
      videoRef.current.duration || internalDuration || controlledDuration || 0;
    setInternalCurrentTime(cur);
    onTimeUpdate?.(cur, dur);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    const dur = videoRef.current.duration;
    if (dur && !isNaN(dur) && dur > 0) {
      setInternalDuration(dur);
    }
    flushPendingHtmlSeek();
  };

  const handleCanPlay = () => {
    flushPendingHtmlSeek();
  };

  const handleVideoError = () => {
    if (!hasErrorFallback && videoSrc) {
      console.warn("Video failed to load from source:", videoSrc);
      setHasErrorFallback(true);
    }
  };

  const curTime = controlledCurrentTime ?? internalCurrentTime;
  const durTime =
    controlledDuration && controlledDuration > 0
      ? controlledDuration
      : internalDuration > 0
        ? internalDuration
        : 1;

  const progressPercent = Math.min(
    100,
    Math.max(0, (curTime / (durTime || 1)) * 100)
  );

  const seekToSeconds = (targetSeconds: number, sendIframeCommand = true) => {
    if (youtubeId) {
      setYtHasStarted(true);
      markYtEnded(false);
      seekGuardRef.current = {
        target: targetSeconds,
        expiresAt: performance.now() + 1500,
      };
      ytTimeAnchorRef.current = {
        baseTime: targetSeconds,
        updatedAt: performance.now(),
      };
      if (sendIframeCommand) {
        // YouTube có thể bỏ qua seek khi đang ở player state ENDED (0).
        // Pause trước giúp seek thủ công hoạt động ổn định sau khi video kết thúc.
        sendYouTubeCommand("pauseVideo");
        if (!ytReadyRef.current) {
          pendingYtSeekRef.current = targetSeconds;
        }
        sendYouTubeCommand("seekTo", [targetSeconds, true]);
      }
      setInternalCurrentTime(targetSeconds);
      onSeek?.(targetSeconds);
      onTimeUpdate?.(targetSeconds, durTime);
    } else {
      applyHtmlSeek(targetSeconds);
      onSeek?.(targetSeconds);
    }
  };

  const getScrubSecondsFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickRatio = Math.max(
      0,
      Math.min(1, (e.clientX - rect.left) / (rect.width || 1))
    );
    return clickRatio * durTime;
  };

  const handleScrubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    isScrubbingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if pointer capture is unsupported
    }
    const targetSeconds = getScrubSecondsFromPointer(e);
    lastYtDragSeekAtRef.current = performance.now();
    seekToSeconds(targetSeconds, true);
  };

  const handleScrubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current) return;
    e.stopPropagation();
    const targetSeconds = getScrubSecondsFromPointer(e);
    const now = performance.now();
    const shouldCommandYoutube = now - lastYtDragSeekAtRef.current >= 120;
    if (shouldCommandYoutube) {
      lastYtDragSeekAtRef.current = now;
    }
    seekToSeconds(targetSeconds, shouldCommandYoutube);
  };

  const handleScrubPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current) return;
    e.stopPropagation();
    isScrubbingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const targetSeconds = getScrubSecondsFromPointer(e);
    seekToSeconds(targetSeconds, true);
  };

  const handleSkip = (secondsDelta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const newTime = Math.max(0, Math.min(durTime, curTime + secondsDelta));
    seekToSeconds(newTime);
  };

  const displayCurrentTime = currentTimeStr || formatTime(curTime);
  const displayDuration = durationStr || formatTime(durTime);
  const resolvedPoster =
    thumbnail || (youtubeId ? getYouTubeThumbnailUrl(youtubeId) : "");
  const showYtPosterCover =
    Boolean(youtubeId) &&
    ((!ytHasStarted && curTime <= 0 && !isPlaying && !ytBuffering) || ytEnded);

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
      {/* 1. Video Playback Element: YouTube iframe (ẩn & cắt bỏ thanh tiêu đề, nút chia sẻ, đồng hồ xem sau, Video khác của YouTube) hoặc HTML5 Video */}
      {youtubeId ? (
        <>
          <div className="relative w-full h-full overflow-hidden bg-black">
            <iframe
              ref={ytIframeRef}
              key={youtubeId}
              src={ytEmbedUrl}
              onLoad={() => {
                sendYouTubeListening();
                sendYouTubeCommand("addEventListener", ["onStateChange"]);
                sendYouTubeCommand("addEventListener", ["onApiChange"]);
                disableYouTubeCaptions();
              }}
              className="absolute border-0 pointer-events-none z-0"
              style={{
                top: "-12.5%",
                left: "-12.5%",
                width: "125%",
                height: "125%",
              }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              title={title || "Learner Video Player"}
            />
          </div>

          {/* Lớp click trong suốt phủ lên iframe để Play/Pause bằng khung điều khiển dự án */}
          <button
            type="button"
            onClick={handleVideoClick}
            aria-label={isPlaying ? "Tạm dừng video" : "Phát video"}
            className="absolute inset-0 z-10 w-full h-full cursor-pointer bg-transparent focus:outline-none"
          />

          {/* Lớp phủ ảnh bìa đặc chỉ hiện trước khi bắt đầu phát hoặc khi kết thúc video để che UI gốc YouTube (không che khi tạm dừng giữa video) */}
          {showYtPosterCover && !hideOverlayChrome && (
            <div
              onClick={handleVideoClick}
              className="absolute inset-0 z-10 flex items-center justify-center bg-black cursor-pointer"
            >
              {resolvedPoster && (
                <img
                  src={resolvedPoster}
                  alt={title || "Video thumbnail"}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-black/30 pointer-events-none" />
            </div>
          )}

          {ytBuffering && !hideOverlayChrome && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/25">
              <div className="w-12 h-12 rounded-full bg-black/60 text-white flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            </div>
          )}
        </>
      ) : (
        <video
          ref={videoRef as any}
          src={videoSrc}
          poster={resolvedPoster}
          playsInline
          preload="metadata"
          onClick={handleVideoClick}
          onTimeUpdate={handleTimeUpdateInternal}
          onEnded={onEnded}
          onLoadedMetadata={handleLoadedMetadata}
          onCanPlay={handleCanPlay}
          onError={handleVideoError}
          className="w-full h-full object-contain bg-black cursor-pointer select-none"
        />
      )}

      {/* 2. Glassmorphic Center Play/Pause Indicator (Shown when paused) */}
      <button
        type="button"
        onClick={handlePlayPauseClick}
        className={cn(
          "absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center z-30 cursor-pointer",
          "bg-slate-950/80 hover:bg-slate-900/90 backdrop-blur-md border border-white/30 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-white hover:scale-110 active:scale-95",
          isPlaying || ytBuffering || hideOverlayChrome
            ? "opacity-0 pointer-events-none scale-90 transition-all duration-150"
            : "opacity-100 scale-100 transition-transform duration-150"
        )}
        title={isPlaying ? "Tạm dừng" : "Phát video"}
      >
        <Play className="w-8 h-8 sm:w-9 sm:h-9 fill-white text-white ml-1 filter drop-shadow-md" />
      </button>

      {/* 3. Subtle Gradient Overlay for Control Bar */}
      <div
        className={cn(
          "absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent pointer-events-none z-20 transition-opacity duration-300",
          (!isPlaying || isHovered) && !hideOverlayChrome ? "opacity-100" : "opacity-0"
        )}
      />

      {/* 4. Video Control Bar (Shown on Hover or when Paused - dùng chung cho cả HTML5 và YouTube) */}
      <div
        className={cn(
          "absolute bottom-0 left-0 w-full z-30 p-3 sm:p-4 bg-gradient-to-t from-black/95 via-black/60 to-transparent flex flex-col gap-2 transition-opacity duration-300",
          (!isPlaying || isHovered) && !hideOverlayChrome
            ? "opacity-100"
            : "opacity-0 pointer-events-none"
        )}
      >
        {/* Progress Bar with Scrubber in Matcha green (#5B8267) */}
        <div
          onClick={(e) => e.stopPropagation()}
          onPointerDown={handleScrubPointerDown}
          onPointerMove={handleScrubPointerMove}
          onPointerUp={handleScrubPointerEnd}
          onPointerCancel={handleScrubPointerEnd}
          className="relative h-2 hover:h-2.5 bg-white/25 rounded-full cursor-pointer group/progress transition-all duration-150 touch-none"
          title="Kéo hoặc nhấp để tua đến vị trí"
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
              title={
                isCinematic
                  ? "Bật đèn (Thoát Lights Out)"
                  : "Chế độ Lights Out (Tập trung)"
              }
            >
              <Lightbulb
                className={cn(
                  "w-3.5 h-3.5",
                  isCinematic
                    ? "text-amber-300 fill-amber-300"
                    : "text-amber-400"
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
                    ? "bg-[#5B8267]/35 text-[#c7dccd] border-[#a3c4ad]/50"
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

      {/* 5. Custom Overlay Slots (e.g. End-screen Recommendation Overlay) */}
      {children}
    </div>
  );
}
