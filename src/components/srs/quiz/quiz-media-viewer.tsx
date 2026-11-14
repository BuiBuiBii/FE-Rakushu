"use client";

import React, { useState, useRef, useEffect } from "react";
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
import toast from "react-hot-toast";

interface QuizMediaViewerProps {
  type?: "AUDIO" | "IMAGE" | "VIDEO" | string;
  audioUrl?: string;
  audioText?: string;
  imageUrl?: string;
  imageCaption?: string;
  videoUrl?: string;
  videoThumbnail?: string;
  videoTitle?: string;
  timestamp?: string;
  startTime?: number | null;
  endTime?: number | null;
  compact?: boolean;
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
  videoUrl,
  videoThumbnail,
  videoTitle,
  timestamp,
  startTime,
  endTime,
  compact = false,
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
  const audioRef = useRef<HTMLVideoElement | null>(null);
  const audioResetTimerRef = useRef<NodeJS.Timeout | null>(null);

  // --- IMAGE MODAL STATE ---
  const [isImageZoomed, setIsImageZoomed] = useState(false);

  // --- VIDEO STATE ---
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [isBufferingVideo, setIsBufferingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoResetTimerRef = useRef<NodeJS.Timeout | null>(null);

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

  // Reset media state khi chuyển câu hỏi hoặc URL thay đổi
  useEffect(() => {
    setIsPlayingAudio(false);
    setIsBufferingAudio(false);
    setAudioProgress(0);
    setIsPlayingVideo(false);
    setIsBufferingVideo(false);
    setVideoProgress(0);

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
  }, [audioUrl, videoUrl, startTime, endTime]);

  // Dọn dẹp tài nguyên khi unmount
  useEffect(() => {
    return () => {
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
  const handleAudioTimeUpdate = () => {
    if (!audioRef.current) return;
    const player = audioRef.current;

    if (player.currentTime >= effectiveEnd || player.ended) {
      player.pause();
      setIsPlayingAudio(false);
      setIsBufferingAudio(false);
      setAudioProgress(100);
      if (audioResetTimerRef.current) clearTimeout(audioResetTimerRef.current);
      audioResetTimerRef.current = setTimeout(() => {
        if (audioRef.current && parsedStart != null) {
          audioRef.current.currentTime = parsedStart;
        }
        setAudioProgress(0);
      }, 700);
      return;
    }

    const total = effectiveEnd - parsedStart;
    const current = Math.max(0, player.currentTime - parsedStart);
    if (total > 0) {
      const pct = Math.min(100, Math.max(0, (current / total) * 100));
      setAudioProgress(pct);
    }
  };

  const handleAudioEnded = () => {
    setIsPlayingAudio(false);
    setIsBufferingAudio(false);
    setAudioProgress(100);
    if (audioResetTimerRef.current) clearTimeout(audioResetTimerRef.current);
    audioResetTimerRef.current = setTimeout(() => {
      if (audioRef.current && parsedStart != null) {
        audioRef.current.currentTime = parsedStart;
      }
      setAudioProgress(0);
    }, 700);
  };

  const togglePlayAudio = () => {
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

    if (isPlayingAudio) {
      player.pause();
      setIsPlayingAudio(false);
      setIsBufferingAudio(false);
      return;
    }

    // Nếu đang ở cuối đoạn hoặc trước startTime, tua lại từ đầu phân đoạn
    if (
      player.currentTime >= effectiveEnd - 0.1 ||
      player.currentTime < parsedStart
    ) {
      player.currentTime = parsedStart;
      setAudioProgress(0);
    }

    player.playbackRate = audioSpeed;
    player
      .play()
      .then(() => {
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
    setAudioProgress(0);
    player.playbackRate = audioSpeed;

    player
      .play()
      .then(() => {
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
    if (!audioText) return;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(audioText);
      utterance.lang = "ja-JP";
      utterance.rate = audioSpeed === 0.75 ? 0.75 : 0.9;
      utterance.onend = () => {
        setIsPlayingAudio(false);
        setAudioProgress(0);
      };
      utterance.onerror = () => {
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
  const handleVideoTimeUpdate = () => {
    if (!videoRef.current) return;
    const player = videoRef.current;

    if (player.currentTime >= effectiveEnd || player.ended) {
      player.pause();
      setIsPlayingVideo(false);
      setIsBufferingVideo(false);
      setVideoProgress(100);
      if (videoResetTimerRef.current) clearTimeout(videoResetTimerRef.current);
      videoResetTimerRef.current = setTimeout(() => {
        if (videoRef.current && parsedStart != null) {
          videoRef.current.currentTime = parsedStart;
        }
        setVideoProgress(0);
      }, 700);
      return;
    }

    const total = effectiveEnd - parsedStart;
    const current = Math.max(0, player.currentTime - parsedStart);
    if (total > 0) {
      const pct = Math.min(100, Math.max(0, (current / total) * 100));
      setVideoProgress(pct);
    }
  };

  const handleVideoEnded = () => {
    setIsPlayingVideo(false);
    setIsBufferingVideo(false);
    setVideoProgress(100);
    if (videoResetTimerRef.current) clearTimeout(videoResetTimerRef.current);
    videoResetTimerRef.current = setTimeout(() => {
      if (videoRef.current && parsedStart != null) {
        videoRef.current.currentTime = parsedStart;
      }
      setVideoProgress(0);
    }, 700);
  };

  const handleToggleVideoPlay = () => {
    if (!videoRef.current) return;
    const player = videoRef.current;

    if (videoResetTimerRef.current) {
      clearTimeout(videoResetTimerRef.current);
      videoResetTimerRef.current = null;
    }

    if (isPlayingVideo) {
      player.pause();
      setIsPlayingVideo(false);
      setIsBufferingVideo(false);
      return;
    }

    // Nếu đang ở cuối đoạn hoặc trước startTime, tua lại từ đầu phân đoạn
    if (
      player.currentTime >= effectiveEnd - 0.1 ||
      player.currentTime < parsedStart
    ) {
      player.currentTime = parsedStart;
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
      });
  };

  const handleReplayVideoSegment = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) return;
    const player = videoRef.current;

    if (videoResetTimerRef.current) clearTimeout(videoResetTimerRef.current);
    player.currentTime = parsedStart;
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
    return (
      <div
        className={cn(
          "w-full rounded-2xl border transition-all duration-200 select-none shadow-sm",
          isPlayingAudio
            ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/15 ring-2 ring-[#5B8267]/20"
            : "border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95",
          compact ? "p-3 sm:p-3.5" : "p-4 sm:p-5"
        )}
      >
        {/* Hidden media player element (HTML5 video element plays MP4/AAC reliably without MIME decoding issues) */}
        {audioUrl && (
          <video
            ref={audioRef}
            src={audioUrl}
            preload="auto"
            playsInline
            className="hidden"
            onLoadedMetadata={() => {
              if (audioRef.current && parsedStart != null) {
                audioRef.current.currentTime = parsedStart;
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
              }
            }}
            onWaiting={() => setIsBufferingAudio(true)}
            onPlaying={() => setIsBufferingAudio(false)}
            onTimeUpdate={handleAudioTimeUpdate}
            onEnded={handleAudioEnded}
          />
        )}

        {/* Top Header: Badge + Tiêu đề bài học */}
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2 truncate">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400 border border-[#5B8267]/20">
              <Headphones className="w-3.5 h-3.5" />
              <span>Audio luyện nghe (Ẩn khung hình)</span>
            </span>
            {videoTitle && (
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[220px] sm:max-w-xs">
                {videoTitle}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
            <span>
              {formatSecondsMmSs(parsedStart)} - {formatSecondsMmSs(parsedEnd)}
            </span>
          </div>
        </div>

        {/* Player Controls Bar */}
        <div className="flex items-center gap-3">
          {/* Nút Play / Pause tròn nổi bật */}
          <button
            type="button"
            onClick={togglePlayAudio}
            disabled={isBufferingAudio}
            className={cn(
              "w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center transition-transform active:scale-95 shadow-md cursor-pointer shrink-0",
              isPlayingAudio
                ? "bg-[#5B8267] text-white animate-pulse"
                : "bg-[#5B8267] hover:bg-[#4a6b54] text-white"
            )}
            title={
              isBufferingAudio
                ? "Đang tải dữ liệu âm thanh..."
                : isPlayingAudio
                ? "Tạm dừng"
                : "Nghe đoạn âm thanh"
            }
          >
            {isBufferingAudio ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlayingAudio ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          {/* Nút phát lại từ đầu phân đoạn */}
          <button
            type="button"
            onClick={handleReplayAudio}
            className="w-9 h-9 rounded-xl flex items-center justify-center border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/40 transition-colors shadow-2xs cursor-pointer shrink-0"
            title="Phát lại đoạn từ đầu"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Thanh Tiến Trình (Progress Bar mượt mà, chạy hết 100% không bị ngắt đuôi) */}
          <div className="flex-1 flex flex-col justify-center gap-1.5 min-w-0">
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative border border-slate-200/60 dark:border-slate-700/60">
              <div
                style={{ width: `${audioProgress}%` }}
                className="h-full rounded-full bg-[#5B8267] transition-all duration-150 ease-linear shadow-xs"
              />
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span>Bắt đầu: {formatSecondsMmSsMs(parsedStart)}</span>
              <span>
                {isPlayingAudio
                  ? "Đang phát đoạn thoại..."
                  : isBufferingAudio
                  ? "Đang đệm âm thanh..."
                  : "Kết thúc: " + formatSecondsMmSsMs(parsedEnd)}
              </span>
            </div>
          </div>

          {/* Tốc độ nghe (1.0x / 0.75x) */}
          <button
            type="button"
            onClick={toggleAudioSpeed}
            className={cn(
              "px-2.5 py-1 rounded-xl text-xs font-bold font-mono border transition-colors cursor-pointer flex items-center gap-1 shrink-0",
              audioSpeed === 0.75
                ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]"
            )}
            title="Đổi tốc độ nghe (1.0x / 0.75x)"
          >
            <Gauge className="w-3.5 h-3.5 text-[#5B8267]" />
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
    const effectiveVideoUrl = videoUrl;
    const effectiveThumb = videoThumbnail || undefined;

    return (
      <div className="w-full flex flex-col items-center select-none">
        <div
          className={cn(
            "relative w-full max-w-xl rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-slate-950 shadow-md group/vid",
            compact ? "max-h-[160px] sm:max-h-[190px]" : "max-h-[220px] sm:max-h-[260px]"
          )}
        >
          {effectiveVideoUrl ? (
            <video
              ref={videoRef}
              src={effectiveVideoUrl}
              poster={effectiveThumb}
              preload="auto"
              playsInline
              onLoadedMetadata={() => {
                if (videoRef.current && parsedStart != null) {
                  videoRef.current.currentTime = parsedStart;
                }
              }}
              onCanPlay={() => {
                setIsBufferingVideo(false);
                if (
                  videoRef.current &&
                  parsedStart != null &&
                  Math.abs(videoRef.current.currentTime - parsedStart) > 0.5 &&
                  !isPlayingVideo
                ) {
                  videoRef.current.currentTime = parsedStart;
                }
              }}
              onWaiting={() => setIsBufferingVideo(true)}
              onPlaying={() => setIsBufferingVideo(false)}
              onTimeUpdate={handleVideoTimeUpdate}
              onEnded={handleVideoEnded}
              className="w-full h-full object-cover max-h-[220px] sm:max-h-[260px]"
            />
          ) : effectiveThumb ? (
            <img
              src={effectiveThumb}
              alt={videoTitle || "Video thumbnail"}
              className="w-full h-full object-cover max-h-[220px] sm:max-h-[260px]"
            />
          ) : (
            <div className="w-full h-full min-h-[160px] bg-slate-950 flex flex-col items-center justify-center text-slate-500 gap-2 p-4">
              <Video className="w-10 h-10 text-[#5B8267]/60" />
              <span className="text-xs font-bold text-slate-300">
                {videoTitle || "Video ngữ cảnh bài học"}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Phân đoạn: {formatSecondsMmSs(parsedStart)} - {formatSecondsMmSs(parsedEnd)}
              </span>
            </div>
          )}

          {/* Nút Play / Pause chính giữa video */}
          <div
            className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/40 transition-colors cursor-pointer"
            onClick={handleToggleVideoPlay}
          >
            <button
              type="button"
              className="w-12 h-12 rounded-full bg-[#5B8267]/90 hover:bg-[#5B8267] text-white flex items-center justify-center shadow-lg transition-transform group-hover/vid:scale-110 cursor-pointer"
              title={
                isBufferingVideo
                  ? "Đang đệm video..."
                  : isPlayingVideo
                  ? "Tạm dừng video"
                  : "Phát đoạn video ngữ cảnh"
              }
            >
              {isBufferingVideo ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : isPlayingVideo ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>
          </div>

          {/* Header Bar của Video Clip (Tên bài học & Phân đoạn phát) */}
          <div className="absolute top-2 left-2 right-2 flex items-center justify-between text-[11px] font-bold text-white bg-black/65 backdrop-blur-xs px-3 py-1.5 rounded-xl">
            <div className="flex items-center gap-1.5 truncate">
              <Video className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">{videoTitle || "Video ngữ cảnh"}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0 font-mono text-emerald-300 text-xs">
              <span>
                {formatSecondsMmSs(parsedStart)} - {formatSecondsMmSs(parsedEnd)}
              </span>
            </div>
          </div>

          {/* Bottom Controls Bar: Thanh tiến trình phân đoạn & Nút phát lại */}
          <div className="absolute bottom-0 inset-x-0 p-2.5 bg-gradient-to-t from-black/85 via-black/50 to-transparent flex flex-col gap-1.5">
            {/* Progress track */}
            <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden relative">
              <div
                style={{ width: `${videoProgress}%` }}
                className="h-full rounded-full bg-[#5B8267] transition-all duration-150 ease-linear"
              />
            </div>

            <div className="flex items-center justify-between text-[10px] text-white/90 font-mono">
              <span>{formatSecondsMmSsMs(parsedStart)}</span>
              <button
                type="button"
                onClick={handleReplayVideoSegment}
                className="px-2 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-[10px] font-bold text-white flex items-center gap-1 backdrop-blur-xs cursor-pointer transition-colors"
                title="Phát lại phân đoạn này"
              >
                <RotateCcw className="w-2.5 h-2.5 text-emerald-300" />
                <span>Phát lại đoạn</span>
              </button>
              <span>{formatSecondsMmSsMs(parsedEnd)}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
