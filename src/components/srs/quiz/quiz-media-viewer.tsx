"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Headphones,
  Image as ImageIcon,
  Video,
  Maximize2,
  X,
  Gauge,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  appendMediaStartFragment,
  getMediaBaseUrl,
  isS3PresignedUrlExpired,
} from "@/lib/s3-media-url";
import {
  getVideoMediaInfo,
  resolveVideoIdFromLesson,
} from "@/services/video-thumbnail-service";
import toast from "react-hot-toast";

interface QuizMediaViewerProps {
  type?: "AUDIO" | "IMAGE" | "VIDEO" | string;
  audioUrl?: string;
  audioText?: string;
  imageUrl?: string;
  imageCaption?: string;
  videoId?: string | null;
  videoUrl?: string;
  videoThumbnail?: string;
  videoTitle?: string;
  timestamp?: string;
  startTime?: number | null;
  endTime?: number | null;
  compact?: boolean;
  seamless?: boolean;
}

function parseMediaSeconds(val: unknown): number | null {
  if (val === undefined || val === null) return null;
  if (typeof val === "number" && !isNaN(val)) return Math.max(0, val);
  const s = String(val).trim();
  if (!s) return null;

  if (!s.includes(":")) {
    const n = parseFloat(s);
    return isNaN(n) ? null : Math.max(0, n);
  }

  const parts = s.split(":").map(Number);
  if (parts.some(isNaN)) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return null;
}

function formatSecondsMmSsMs(sec: number): string {
  if (isNaN(sec) || sec < 0) return "00:00.00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 100);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(ms).padStart(2, "0")}`;
}

function formatSecondsMmSs(sec: number): string {
  if (isNaN(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function QuizMediaViewer({
  type,
  audioUrl,
  audioText,
  imageUrl,
  imageCaption,
  videoId,
  videoUrl,
  videoThumbnail,
  videoTitle,
  timestamp,
  startTime,
  endTime,
  compact = false,
  seamless = false,
}: QuizMediaViewerProps) {
  // Parse timing
  const parsedStart =
    parseMediaSeconds(startTime) ?? parseMediaSeconds(timestamp) ?? 0;
  const rawEnd = parseMediaSeconds(endTime);
  const parsedEnd =
    rawEnd != null && rawEnd > parsedStart ? rawEnd : parsedStart + 5;

  // Bổ sung đệm đuôi 0.45s để audio/video phát trọn vẹn ngữ âm cuối câu (tránh bị ngắt cụt như 「〜ですか」,「〜ますか」)
  const AUDIO_TAIL_PADDING = 0.45;
  const effectiveEnd = parsedEnd + AUDIO_TAIL_PADDING;

  // --- AUDIO STATE ---
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isBufferingAudio, setIsBufferingAudio] = useState(false);
  const [audioSpeed, setAudioSpeed] = useState<number>(1.0);
  const [audioProgress, setAudioProgress] = useState<number>(0);
  const [currentAudioTime, setCurrentAudioTime] = useState<number>(parsedStart);
  const audioRef = useRef<HTMLVideoElement | null>(null);
  const audioResetTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isSpeechPlayingRef = useRef<boolean>(false);
  const speechStartTimeRef = useRef<number>(0);
  const speechDurationRef = useRef<number>(1500);

  // --- IMAGE MODAL STATE ---
  const [isImageZoomed, setIsImageZoomed] = useState(false);

  // --- VIDEO STATE ---
  const [activeVideoUrl, setActiveVideoUrl] = useState<string>(() =>
    videoUrl && !isS3PresignedUrlExpired(videoUrl) ? videoUrl : ""
  );
  const [isRefreshingVideoUrl, setIsRefreshingVideoUrl] = useState<boolean>(() =>
    Boolean(videoUrl && isS3PresignedUrlExpired(videoUrl))
  );
  const [videoLoadError, setVideoLoadError] = useState<string | null>(null);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [isBufferingVideo, setIsBufferingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [currentVideoTime, setCurrentVideoTime] = useState<number>(parsedStart);
  const [isPortraitVideo, setIsPortraitVideo] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoResetTimerRef = useRef<NodeJS.Timeout | null>(null);
  const activeVideoUrlRef = useRef<string>(activeVideoUrl);
  activeVideoUrlRef.current = activeVideoUrl;
  const videoLoadErrorRef = useRef<string | null>(videoLoadError);
  videoLoadErrorRef.current = videoLoadError;
  const videoRefreshAttemptedRef = useRef<boolean>(false);

  const refreshVideoUrl = useCallback(async () => {
    const resolvedVideoId =
      videoId ||
      resolveVideoIdFromLesson({
        videoUrl: videoUrl || activeVideoUrlRef.current,
        videoTitle,
      });
    if (!resolvedVideoId) {
      setVideoLoadError("Không thể làm mới đường dẫn video.");
      setIsRefreshingVideoUrl(false);
      return null;
    }

    setIsRefreshingVideoUrl(true);
    setVideoLoadError(null);
    try {
      const mediaInfo = await getVideoMediaInfo(resolvedVideoId);
      if (mediaInfo.videoUrl && !isS3PresignedUrlExpired(mediaInfo.videoUrl)) {
        setActiveVideoUrl(mediaInfo.videoUrl);
        setVideoLoadError(null);
        videoRefreshAttemptedRef.current = false;
        return mediaInfo.videoUrl;
      }
      setVideoLoadError("Không thể làm mới đường dẫn video.");
      return null;
    } catch {
      setVideoLoadError("Lỗi kết nối khi làm mới video.");
      return null;
    } finally {
      setIsRefreshingVideoUrl(false);
    }
  }, [videoId, videoUrl, videoTitle]);

  // Nhận diện loại media cần hiển thị
  const rawType = (type || "").toUpperCase();
  const isVideo =
    rawType.includes("VIDEO") ||
    Boolean(videoUrl && !rawType.includes("AUDIO") && !rawType.includes("DICTATION"));
  const isAudio =
    !isVideo &&
    (rawType.includes("AUDIO") ||
      rawType.includes("DICTATION") ||
      rawType.includes("LISTEN") ||
      Boolean(audioUrl) ||
      Boolean(audioText && rawType.includes("LISTEN")));
  const isImage = !isVideo && !isAudio && (rawType.includes("IMAGE") || Boolean(imageUrl));

  // Reset media state khi chuyển câu hỏi hoặc URL thay đổi (giữ nguyên activeVideoUrl nếu chỉ đổi chữ ký presigned của cùng 1 file S3)
  useEffect(() => {
    const currentVid = activeVideoUrlRef.current;
    const isSameFreshVideoFile =
      Boolean(videoUrl) &&
      Boolean(currentVid) &&
      !videoLoadErrorRef.current &&
      !isS3PresignedUrlExpired(currentVid) &&
      getMediaBaseUrl(currentVid) === getMediaBaseUrl(videoUrl);

    if (isSameFreshVideoFile) {
      return;
    }

    isSpeechPlayingRef.current = false;
    setIsPlayingAudio(false);
    setIsBufferingAudio(false);
    setAudioProgress(0);
    setCurrentAudioTime(parsedStart);
    setIsPlayingVideo(false);
    setIsBufferingVideo(false);
    setVideoProgress(0);
    setCurrentVideoTime(parsedStart);
    setIsPortraitVideo(false);
    videoRefreshAttemptedRef.current = false;

    if (videoUrl) {
      if (isS3PresignedUrlExpired(videoUrl)) {
        setActiveVideoUrl("");
        void refreshVideoUrl();
      } else {
        setActiveVideoUrl(videoUrl);
        setVideoLoadError(null);
        setIsRefreshingVideoUrl(false);
      }
    } else {
      setActiveVideoUrl("");
      setVideoLoadError(null);
      setIsRefreshingVideoUrl(false);
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    if (audioResetTimerRef.current) clearTimeout(audioResetTimerRef.current);
    if (videoResetTimerRef.current) clearTimeout(videoResetTimerRef.current);

    if (audioRef.current) {
      audioRef.current.pause();
      if (parsedStart != null) audioRef.current.currentTime = parsedStart;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      if (parsedStart != null) videoRef.current.currentTime = parsedStart;
    }
  }, [audioUrl, videoUrl, startTime, endTime, parsedStart, refreshVideoUrl]);

  // Dọn dẹp tài nguyên khi unmount
  useEffect(() => {
    return () => {
      isSpeechPlayingRef.current = false;
      if (audioResetTimerRef.current) clearTimeout(audioResetTimerRef.current);
      if (videoResetTimerRef.current) clearTimeout(videoResetTimerRef.current);
      if (audioRef.current) audioRef.current.pause();
      if (videoRef.current) videoRef.current.pause();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // ── XỬ LÝ AUDIO HỘI THOẠI ──────────────────────────────────────────────────────────
  // ── RAF Ticker 60fps đồng bộ thời gian và thanh tiến trình Audio mượt mà ─────────────
  useEffect(() => {
    if (!isPlayingAudio) return;
    let animId: number;

    const tick = () => {
      // 1. Trường hợp đang phát âm qua Speech Synthesis (TTS):
      if (isSpeechPlayingRef.current) {
        const elapsed = performance.now() - speechStartTimeRef.current;
        const dur = Math.max(600, speechDurationRef.current);
        const pct = Math.min(98, Math.max(0, (elapsed / dur) * 100));
        setAudioProgress(pct);
        animId = requestAnimationFrame(tick);
        return;
      }

      // 2. Trường hợp phát âm qua HTML5 Media Player:
      const player = audioRef.current;
      if (player && !player.paused) {
        const cur = player.currentTime;

        // Chỉ đồng bộ lại nếu chưa seeking và lệch quá nhiều (>0.5s)
        if (!player.seeking && cur < parsedStart - 0.5) {
          player.currentTime = parsedStart;
          setCurrentAudioTime(parsedStart);
          setAudioProgress(0);
          animId = requestAnimationFrame(tick);
          return;
        }

        setCurrentAudioTime(cur);

        const total = effectiveEnd - parsedStart;
        if (total > 0) {
          const progressTime = Math.max(0, cur - parsedStart);
          const pct = Math.min(100, Math.max(0, (progressTime / total) * 100));
          setAudioProgress(pct);
        }

        if (cur >= effectiveEnd || player.ended) {
          player.pause();
          setIsPlayingAudio(false);
          setIsBufferingAudio(false);
          setAudioProgress(100);
          setCurrentAudioTime(effectiveEnd);

          if (audioResetTimerRef.current) clearTimeout(audioResetTimerRef.current);
          audioResetTimerRef.current = setTimeout(() => {
            if (audioRef.current && parsedStart != null) {
              audioRef.current.currentTime = parsedStart;
            }
            setAudioProgress(0);
            setCurrentAudioTime(parsedStart);
          }, 500);
          return;
        }
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [isPlayingAudio, parsedStart, effectiveEnd]);

  const handleAudioTimeUpdate = () => {
    if (!audioRef.current) return;
    const player = audioRef.current;

    // Nếu chưa đạt mốc parsedStart, tua về parsedStart
    if (player.currentTime < parsedStart - 0.15) {
      player.currentTime = parsedStart;
      setCurrentAudioTime(parsedStart);
      setAudioProgress(0);
      return;
    }

    setCurrentAudioTime(player.currentTime);

    if (player.currentTime >= effectiveEnd || player.ended) {
      player.pause();
      setIsPlayingAudio(false);
      setIsBufferingAudio(false);
      setAudioProgress(100);
      setCurrentAudioTime(effectiveEnd);
      if (audioResetTimerRef.current) clearTimeout(audioResetTimerRef.current);
      audioResetTimerRef.current = setTimeout(() => {
        if (audioRef.current && parsedStart != null) {
          audioRef.current.currentTime = parsedStart;
        }
        setAudioProgress(0);
        setCurrentAudioTime(parsedStart);
      }, 500);
      return;
    }

    const total = effectiveEnd - parsedStart;
    const current = Math.max(0, player.currentTime - parsedStart);
    if (total > 0) {
      const pct = Math.min(100, Math.max(0, (current / total) * 100));
      setAudioProgress(pct);
    }
  };

  const handleSeekAudio = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current) return;
    const player = audioRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const total = effectiveEnd - parsedStart;
    const targetTime = parsedStart + ratio * total;
    player.currentTime = targetTime;
    setCurrentAudioTime(targetTime);
    setAudioProgress(ratio * 100);
  };

  const handleAudioEnded = () => {
    setIsPlayingAudio(false);
    setIsBufferingAudio(false);
    setAudioProgress(100);
    setCurrentAudioTime(effectiveEnd);
    if (audioResetTimerRef.current) clearTimeout(audioResetTimerRef.current);
    audioResetTimerRef.current = setTimeout(() => {
      if (audioRef.current && parsedStart != null) {
        audioRef.current.currentTime = parsedStart;
      }
      setAudioProgress(0);
      setCurrentAudioTime(parsedStart);
    }, 700);
  };

  const togglePlayAudio = () => {
    // 1. Kiểm tra nếu đang phát (dù bằng HTML5 player hay Web Speech Synthesis) -> Dừng ngay lập tức!
    const isPlayerPlaying = Boolean(audioRef.current && !audioRef.current.paused);
    const isSpeechSpeaking = typeof window !== "undefined" && Boolean(window.speechSynthesis?.speaking);

    if (isPlayingAudio || isPlayerPlaying || isSpeechSpeaking || isSpeechPlayingRef.current) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      isSpeechPlayingRef.current = false;
      setIsPlayingAudio(false);
      setIsBufferingAudio(false);
      setAudioProgress(0);
      return;
    }

    if (!audioUrl) {
      fallbackSpeechAudio();
      return;
    }

    if (!audioRef.current) return;
    const player = audioRef.current;

    if (audioResetTimerRef.current) {
      clearTimeout(audioResetTimerRef.current);
      audioResetTimerRef.current = null;
    }

    // Nếu đang ở cuối đoạn hoặc trước startTime, tua lại từ đầu phân đoạn
    if (
      player.currentTime >= effectiveEnd - 0.1 ||
      player.currentTime < parsedStart
    ) {
      player.currentTime = parsedStart;
      setCurrentAudioTime(parsedStart);
      setAudioProgress(0);
    }

    player.playbackRate = audioSpeed;
    player
      .play()
      .then(() => {
        isSpeechPlayingRef.current = false;
        setIsPlayingAudio(true);
        setIsBufferingAudio(false);
      })
      .catch((err) => {
        console.warn("Lỗi phát audio player, chuyển sang Web Speech fallback:", err);
        fallbackSpeechAudio();
      });
  };

  const handleReplayAudio = () => {
    if (!audioUrl) {
      fallbackSpeechAudio();
      return;
    }
    if (!audioRef.current) return;
    const player = audioRef.current;

    if (audioResetTimerRef.current) clearTimeout(audioResetTimerRef.current);
    player.currentTime = parsedStart;
    setCurrentAudioTime(parsedStart);
    setAudioProgress(0);
    player.playbackRate = audioSpeed;

    player
      .play()
      .then(() => {
        isSpeechPlayingRef.current = false;
        setIsPlayingAudio(true);
        setIsBufferingAudio(false);
      })
      .catch(() => {
        fallbackSpeechAudio();
      });
  };

  const toggleAudioSpeed = () => {
    const nextSpeed = audioSpeed === 1.0 ? 0.75 : 1.0;
    setAudioSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
    toast.success(`Tốc độ nghe: ${nextSpeed}x`, { id: "speed-toggle", duration: 1200 });
  };

  const fallbackSpeechAudio = () => {
    if (!audioText) {
      toast.error("Không thể tải đoạn âm thanh câu thoại.");
      return;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      if (isPlayingAudio || window.speechSynthesis.speaking || isSpeechPlayingRef.current) {
        window.speechSynthesis.cancel();
        isSpeechPlayingRef.current = false;
        setIsPlayingAudio(false);
        setAudioProgress(0);
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(audioText);
      utterance.lang = "ja-JP";
      const rate = audioSpeed === 0.75 ? 0.75 : 0.9;
      utterance.rate = rate;

      // Ước tính thời lượng phát âm dựa trên độ dài chuỗi và tốc độ đọc
      const cleanLen = audioText.replace(/\s+/g, "").length;
      const estimatedMs = Math.max(1200, Math.round((cleanLen * 260) / rate));
      speechStartTimeRef.current = performance.now();
      speechDurationRef.current = estimatedMs;
      isSpeechPlayingRef.current = true;

      utterance.onend = () => {
        isSpeechPlayingRef.current = false;
        setAudioProgress(100);
        if (audioResetTimerRef.current) clearTimeout(audioResetTimerRef.current);
        audioResetTimerRef.current = setTimeout(() => {
          setIsPlayingAudio(false);
          setAudioProgress(0);
        }, 350);
      };
      utterance.onerror = () => {
        isSpeechPlayingRef.current = false;
        setIsPlayingAudio(false);
        setAudioProgress(0);
      };
      setIsPlayingAudio(true);
      window.speechSynthesis.speak(utterance);
    } else {
      toast.error("Trình duyệt không hỗ trợ phát âm!");
    }
  };

  // ── XỬ LÝ VIDEO CLIP NGỮ CẢNH ──────────────────────────────────────────────────────────
  // ── RAF Ticker 60fps đồng bộ thời gian và thanh tiến trình Video mượt mà ─────────────
  useEffect(() => {
    if (!isPlayingVideo) return;
    let animId: number;

    const tick = () => {
      const player = videoRef.current;
      if (player) {
        const cur = player.currentTime;
        setCurrentVideoTime(cur);

        const total = effectiveEnd - parsedStart;
        if (total > 0) {
          const progressTime = Math.max(0, cur - parsedStart);
          const pct = Math.min(100, Math.max(0, (progressTime / total) * 100));
          setVideoProgress(pct);
        }

        if (cur >= effectiveEnd || player.ended) {
          player.pause();
          setIsPlayingVideo(false);
          setIsBufferingVideo(false);
          setVideoProgress(100);
          setCurrentVideoTime(effectiveEnd);
          return;
        }
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [isPlayingVideo, parsedStart, effectiveEnd]);

  const handleVideoTimeUpdate = () => {
    if (!videoRef.current) return;
    const player = videoRef.current;

    if (player.currentTime >= effectiveEnd || player.ended) {
      player.pause();
      setIsPlayingVideo(false);
      setIsBufferingVideo(false);
      setVideoProgress(100);
      setCurrentVideoTime(effectiveEnd);
      return;
    }

    setCurrentVideoTime(player.currentTime);
    const total = effectiveEnd - parsedStart;
    const current = Math.max(0, player.currentTime - parsedStart);
    if (total > 0) {
      const pct = Math.min(100, Math.max(0, (current / total) * 100));
      setVideoProgress(pct);
    }
  };

  const handleSeekVideo = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    const player = videoRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const total = effectiveEnd - parsedStart;
    // Đảm bảo không tua vượt quá mép cuối phân đoạn
    const targetTime = Math.min(effectiveEnd - 0.05, parsedStart + ratio * total);
    player.currentTime = targetTime;
    setCurrentVideoTime(targetTime);
    setVideoProgress(ratio * 100);
  };

  const handleVideoEnded = () => {
    setIsPlayingVideo(false);
    setIsBufferingVideo(false);
    setVideoProgress(100);
    setCurrentVideoTime(effectiveEnd);
  };

  const handleVideoError = () => {
    if (!isRefreshingVideoUrl && !videoRefreshAttemptedRef.current) {
      videoRefreshAttemptedRef.current = true;
      setIsPlayingVideo(false);
      setIsBufferingVideo(false);
      void refreshVideoUrl();
    } else {
      setIsPlayingVideo(false);
      setIsBufferingVideo(false);
      setVideoLoadError("Không thể tải video phân đoạn này.");
    }
  };

  const handleToggleVideoPlay = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    if (isRefreshingVideoUrl) return;
    if (
      videoLoadError ||
      !activeVideoUrlRef.current ||
      isS3PresignedUrlExpired(activeVideoUrlRef.current)
    ) {
      videoRefreshAttemptedRef.current = false;
      void refreshVideoUrl();
      return;
    }

    if (!videoRef.current) return;
    const player = videoRef.current;

    if (videoResetTimerRef.current) {
      clearTimeout(videoResetTimerRef.current);
      videoResetTimerRef.current = null;
    }

    if (isPlayingVideo || !player.paused) {
      player.pause();
      setIsPlayingVideo(false);
      setIsBufferingVideo(false);
      return;
    }

    // Nếu đang ở cuối đoạn hoặc đã xem hết 100% hoặc trước startTime, tua lại từ đầu phân đoạn
    if (
      player.currentTime >= effectiveEnd - 0.1 ||
      player.currentTime < parsedStart ||
      videoProgress >= 100
    ) {
      player.currentTime = parsedStart;
      setCurrentVideoTime(parsedStart);
      setVideoProgress(0);
    }

    player
      .play()
      .then(() => {
        setIsPlayingVideo(true);
        setIsBufferingVideo(false);
      })
      .catch((err) => {
        console.warn("Lỗi phát video:", err);
        setIsPlayingVideo(false);
        setIsBufferingVideo(false);
        if (!videoRefreshAttemptedRef.current) {
          videoRefreshAttemptedRef.current = true;
          void refreshVideoUrl();
        }
      });
  };

  const handleReplayVideoSegment = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) return;
    const player = videoRef.current;

    if (videoResetTimerRef.current) clearTimeout(videoResetTimerRef.current);
    player.currentTime = parsedStart;
    setCurrentVideoTime(parsedStart);
    setVideoProgress(0);

    player
      .play()
      .then(() => {
        setIsPlayingVideo(true);
        setIsBufferingVideo(false);
      })
      .catch(() => {
        setIsPlayingVideo(false);
        setIsBufferingVideo(false);
      });
  };

  // ───────────────────────────────────────────────────────────────────────────────────
  // 1. GIAO DIỆN AUDIO / LISTENING (KHUNG HÌNH VIDEO ĐƯỢC CHE ĐỂ LUYỆN NGHE CHÍNH TẢ)
  // ───────────────────────────────────────────────────────────────────────────────────
  if (isAudio) {
    const segmentDuration = Math.max(1, effectiveEnd - parsedStart);
    const segmentElapsed = Math.min(
      segmentDuration,
      Math.max(0, currentAudioTime - parsedStart)
    );

    return (
      <div
        className={cn(
          "w-full rounded-2xl border transition-all duration-200 select-none shadow-sm",
          isPlayingAudio
            ? "border-[#5B8267] bg-[#5B8267]/[0.07] dark:bg-[#5B8267]/15 ring-2 ring-[#5B8267]/20"
            : "border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40",
          compact ? "p-3 sm:p-3.5" : "p-3.5 sm:p-4 space-y-2.5"
        )}
      >
        {/* Hidden media player element (HTML5 video element plays MP4/AAC reliably without MIME decoding issues) */}
        {audioUrl && (
          <video
            ref={audioRef}
            src={audioUrl}
            preload="auto"
            playsInline
            aria-hidden="true"
            tabIndex={-1}
            className="absolute -top-[9999px] -left-[9999px] w-1 h-1 opacity-0 pointer-events-none -z-50"
            onLoadedMetadata={() => {
              if (audioRef.current && parsedStart != null) {
                audioRef.current.currentTime = parsedStart;
                setCurrentAudioTime(parsedStart);
              }
            }}
            onCanPlay={() => {
              setIsBufferingAudio(false);
              if (
                audioRef.current &&
                parsedStart != null &&
                audioRef.current.currentTime < parsedStart
              ) {
                audioRef.current.currentTime = parsedStart;
                setCurrentAudioTime(parsedStart);
              }
            }}
            onWaiting={() => setIsBufferingAudio(true)}
            onPlaying={() => setIsBufferingAudio(false)}
            onPlay={() => setIsPlayingAudio(true)}
            onPause={() => setIsPlayingAudio(false)}
            onTimeUpdate={handleAudioTimeUpdate}
            onEnded={handleAudioEnded}
          />
        )}

        {/* Top Studio Status Strip (Hiển thị trên Quiz Attempt khi không ở chế độ compact) */}
        {!compact && (
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="inline-flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-300">
              <Headphones
                className={cn(
                  "w-3.5 h-3.5 shrink-0",
                  isPlayingAudio
                    ? "text-[#5B8267] dark:text-emerald-400"
                    : "text-slate-400 dark:text-slate-500"
                )}
              />
              <span>
                {isPlayingAudio
                  ? "Đang phát đoạn hội thoại..."
                  : "Nhấn nút phát để lắng nghe câu thoại"}
              </span>
            </div>
            <span className="font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              {formatSecondsMmSs(segmentElapsed)} / {formatSecondsMmSs(segmentDuration)}
            </span>
          </div>
        )}

        {/* Player Controls Bar */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Nút Play / Pause tròn nổi bật */}
          <button
            type="button"
            onClick={togglePlayAudio}
            aria-label={isPlayingAudio ? "Tạm dừng âm thanh" : "Nghe đoạn âm thanh"}
            className={cn(
              "w-11 h-11 rounded-xl flex items-center justify-center transition-colors shadow-sm cursor-pointer shrink-0",
              isPlayingAudio
                ? "bg-[#4a6b54] text-white"
                : "bg-[#5B8267] hover:bg-[#4a6b54] text-white"
            )}
            title={isPlayingAudio ? "Tạm dừng" : "Nghe đoạn âm thanh"}
          >
            {isBufferingAudio ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlayingAudio ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          {/* Thanh Tiến Trình (Progress Bar mượt mà, có thể click tua) */}
          <div className="flex-1 flex flex-col justify-center min-w-0">
            <div
              onClick={handleSeekAudio}
              className="group/seek h-3 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden relative border border-slate-200/90 dark:border-slate-700/80 cursor-pointer flex items-center p-0.5 select-none"
              title="Click để tua đến đoạn cần nghe"
            >
              <div
                style={{ width: `${audioProgress}%` }}
                className="h-full rounded-full bg-[#5B8267] transition-all duration-75 ease-linear relative"
              />
            </div>
          </div>

          {/* Nút Nghe lại từ đầu đoạn */}
          <button
            type="button"
            onClick={handleReplayAudio}
            aria-label="Nghe lại từ đầu đoạn"
            title="Nghe lại từ đầu đoạn"
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-[#5B8267] hover:text-[#5B8267] dark:hover:text-emerald-400 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Tốc độ nghe (1.0x / 0.75x) */}
          <button
            type="button"
            onClick={toggleAudioSpeed}
            className={cn(
              "h-9 px-2.5 rounded-xl text-xs font-bold font-mono border transition-colors cursor-pointer flex items-center gap-1 shrink-0",
              audioSpeed === 0.75
                ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]"
            )}
            title="Đổi tốc độ nghe (1.0x / 0.75x)"
          >
            <Gauge className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400" />
            <span>{audioSpeed}x</span>
          </button>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────────────
  // 2. GIAO DIỆN HÌNH ẢNH / IMAGE CONTEXT
  // ───────────────────────────────────────────────────────────────────────────────────
  if (isImage && imageUrl) {
    return (
      <>
        <div className="w-full flex flex-col items-center select-none">
          <div className="relative group/img overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-900/5 dark:bg-slate-950 shadow-2xs">
            <img
              src={imageUrl}
              alt={imageCaption || "Hình ảnh ngữ cảnh câu hỏi"}
              className={cn(
                "object-cover transition-transform duration-300 group-hover/img:scale-105",
                compact
                  ? "max-h-[110px] sm:max-h-[130px] w-auto max-w-full"
                  : "max-h-[160px] sm:max-h-[190px] w-auto max-w-full"
              )}
            />

            {/* Nút phóng to ảnh chi tiết */}
            <button
              type="button"
              onClick={() => setIsImageZoomed(true)}
              className="absolute top-2 right-2 p-1.5 rounded-xl bg-black/60 hover:bg-black/80 text-white backdrop-blur-xs transition-colors cursor-pointer shadow-sm opacity-90 group-hover/img:opacity-100"
              title="Phóng to ảnh xem chi tiết"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>

            {/* Tag chú thích nhỏ góc dưới */}
            <div className="absolute bottom-1.5 left-2 px-2 py-0.5 rounded-lg bg-black/65 backdrop-blur-xs text-[10px] font-bold text-white flex items-center gap-1">
              <ImageIcon className="w-3 h-3 text-emerald-400" />
              <span className="truncate max-w-[200px]">{imageCaption || "Ngữ cảnh hình ảnh"}</span>
            </div>
          </div>
        </div>

        {/* Modal phóng to ảnh Lightbox toàn màn hình khi người dùng cần soi chi tiết */}
        {isImageZoomed && (
          <div
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsImageZoomed(false)}
          >
            <div
              className="relative max-w-3xl max-h-[90vh] bg-slate-900 rounded-3xl overflow-hidden p-2 shadow-2xl border border-slate-700"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsImageZoomed(false)}
                className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/60 hover:bg-black/90 text-white transition-colors cursor-pointer"
                title="Đóng xem ảnh"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={imageUrl}
                alt={imageCaption || "Hình ảnh phóng to"}
                className="max-h-[80vh] w-auto rounded-2xl object-contain mx-auto"
              />
              {imageCaption && (
                <p className="text-center text-xs text-slate-300 font-medium py-2 px-4">
                  {imageCaption}
                </p>
              )}
            </div>
          </div>
        )}
      </>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────────────
  // 3. GIAO DIỆN VIDEO CLIP NGỮ CẢNH (PHÁT CHÍNH XÁC PHÂN ĐOẠN KHÚC CẦN COI ĐỂ LÀM ĐỀ)
  // ───────────────────────────────────────────────────────────────────────────────────
  if (isVideo) {
    const effectiveVideoUrl = activeVideoUrl;
    const videoSrcWithFragment = effectiveVideoUrl
      ? appendMediaStartFragment(effectiveVideoUrl, parsedStart)
      : undefined;
    const effectiveThumb = videoThumbnail || undefined;

    return (
      <div className="w-full flex flex-col items-center select-none">
        <div
          className={cn(
            "relative w-full aspect-video bg-slate-950 group/vid flex items-center justify-center overflow-hidden",
            !seamless &&
              cn(
                "rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-md",
                compact ? "max-w-[420px]" : "max-w-[480px]"
              )
          )}
        >
          {videoSrcWithFragment ? (
            <video
              key={effectiveVideoUrl}
              ref={videoRef}
              src={videoSrcWithFragment}
              poster={effectiveThumb}
              preload="auto"
              playsInline
              onLoadedMetadata={() => {
                if (videoRef.current) {
                  const { videoWidth, videoHeight } = videoRef.current;
                  setIsPortraitVideo(
                    videoWidth > 0 && videoHeight > 0 && videoHeight > videoWidth
                  );
                  if (
                    parsedStart != null &&
                    Math.abs(videoRef.current.currentTime - parsedStart) > 0.5
                  ) {
                    videoRef.current.currentTime = parsedStart;
                    setCurrentVideoTime(parsedStart);
                  }
                }
                setVideoLoadError(null);
              }}
              onCanPlay={() => {
                setIsBufferingVideo(false);
                setVideoLoadError(null);
                if (
                  videoRef.current &&
                  parsedStart != null &&
                  Math.abs(videoRef.current.currentTime - parsedStart) > 0.5 &&
                  !isPlayingVideo
                ) {
                  videoRef.current.currentTime = parsedStart;
                  setCurrentVideoTime(parsedStart);
                }
              }}
              onWaiting={() => setIsBufferingVideo(true)}
              onPlaying={() => {
                setIsBufferingVideo(false);
                setVideoLoadError(null);
              }}
              onPlay={() => setIsPlayingVideo(true)}
              onPause={() => setIsPlayingVideo(false)}
              onTimeUpdate={handleVideoTimeUpdate}
              onEnded={handleVideoEnded}
              onError={handleVideoError}
              className={cn(
                "w-full h-full bg-slate-950",
                isPortraitVideo ? "object-contain" : "object-cover"
              )}
            />
          ) : effectiveThumb ? (
            <img
              src={effectiveThumb}
              alt={videoTitle || "Video thumbnail"}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 gap-2 p-4">
              <Video className="w-10 h-10 text-[#5B8267]/60" />
              <span className="text-xs font-bold text-slate-300">
                {videoTitle || "Video ngữ cảnh bài học"}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Phân đoạn: {formatSecondsMmSs(parsedStart)} - {formatSecondsMmSs(parsedEnd)}
              </span>
            </div>
          )}

          {/* Nút Play / Pause chính giữa video (tự ẩn khi đang phát để không che phụ đề và mặt nhân vật, rê chuột vào sẽ hiện ra) */}
          <div
            className={cn(
              "absolute inset-0 flex items-center justify-center transition-all duration-200 cursor-pointer",
              isPlayingVideo
                ? "bg-black/15 opacity-0 group-hover/vid:opacity-100 hover:bg-black/30"
                : "bg-black/35 opacity-100"
            )}
            onClick={handleToggleVideoPlay}
          >
            <button
              type="button"
              className="w-12 h-12 rounded-full bg-[#5B8267]/90 hover:bg-[#5B8267] text-white flex items-center justify-center shadow-lg transition-transform group-hover/vid:scale-110 cursor-pointer"
              title={
                isRefreshingVideoUrl
                  ? "Đang làm mới đường dẫn video..."
                  : videoLoadError
                  ? "Bấm để tải lại video"
                  : isBufferingVideo
                  ? "Đang đệm video..."
                  : isPlayingVideo
                  ? "Tạm dừng video"
                  : videoProgress >= 100
                  ? "Phát lại phân đoạn"
                  : "Phát đoạn video ngữ cảnh"
              }
            >
              {isRefreshingVideoUrl || isBufferingVideo ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : videoLoadError ? (
                <RotateCcw className="w-6 h-6 text-amber-300" />
              ) : isPlayingVideo ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : videoProgress >= 100 ? (
                <RotateCcw className="w-6 h-6 text-white" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>
          </div>

          {/* Bottom Controls Bar: Thanh tiến trình phân đoạn & Nút phát lại */}
          <div className="absolute bottom-0 inset-x-0 p-2.5 bg-gradient-to-t from-black/85 via-black/50 to-transparent flex flex-col gap-1.5">
            {/* Progress track (Có thể click để tua phân đoạn video) */}
            <div
              onClick={handleSeekVideo}
              className="h-2.5 w-full rounded-full bg-white/20 overflow-hidden relative cursor-pointer p-0.5 flex items-center"
              title="Click để tua đến đoạn cần xem"
            >
              <div
                style={{ width: `${videoProgress}%` }}
                className="h-full rounded-full bg-[#5B8267] transition-all duration-75 ease-linear"
              />
            </div>

            <div className="flex items-center justify-between text-[10.5px] text-white/90 font-mono">
              <span className="font-bold text-emerald-300">{formatSecondsMmSsMs(currentVideoTime)}</span>
              <button
                type="button"
                onClick={handleReplayVideoSegment}
                className="px-2 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-[10px] font-bold text-white flex items-center gap-1 backdrop-blur-xs cursor-pointer transition-colors"
                title="Phát lại phân đoạn này"
              >
                <RotateCcw className="w-2.5 h-2.5 text-emerald-300" />
                <span>Phát lại đoạn</span>
              </button>
              <span>{formatSecondsMmSsMs(effectiveEnd)}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
