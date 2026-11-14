"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Headphones,
  Image as ImageIcon,
  Video,
  Maximize2,
  X,
  Gauge,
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
  if (typeof val === "number" && !isNaN(val)) return Math.max(0, val);
  if (typeof val !== "string" || !val.trim()) return null;
  const s = val.trim();
  if (/^\d+(\.\d+)?$/.test(s)) {
    const n = parseFloat(s);
    return isNaN(n) ? null : Math.max(0, n);
  }
  const parts = s.split(":").map(Number);
  if (parts.some(isNaN)) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return null;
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
    typeof startTime === "number"
      ? startTime
      : parseMediaSeconds(timestamp);
  const parsedEnd =
    typeof endTime === "number" && parsedStart != null && endTime > parsedStart
      ? endTime
      : parsedStart != null
      ? parsedStart + 5
      : null;

  // --- AUDIO STATE ---
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioSpeed, setAudioSpeed] = useState<number>(1.0);
  const [audioProgress, setAudioProgress] = useState<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- IMAGE MODAL STATE ---
  const [isImageZoomed, setIsImageZoomed] = useState(false);

  // --- VIDEO STATE ---
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Nhận diện loại media cần hiển thị
  const isAudio =
    type?.includes("AUDIO") ||
    type?.includes("LISTENING") ||
    Boolean(audioUrl) ||
    Boolean(audioText && type?.includes("LISTEN"));
  const isImage = type?.includes("IMAGE") || Boolean(imageUrl);
  const isVideo = type?.includes("VIDEO") || Boolean(videoUrl);

  // Xử lý Audio phát âm (Ưu tiên HTML5 audio nếu có url, fallback Web Speech Synthesis ja-JP)
  const togglePlayAudio = () => {
    if (isPlayingAudio) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlayingAudio(false);
      return;
    }

    if (audioUrl) {
      if (!audioRef.current) {
        const audio = new Audio(audioUrl);
        audio.preload = "metadata";
        audio.playbackRate = audioSpeed;
        audio.onended = () => {
          setIsPlayingAudio(false);
          setAudioProgress(0);
        };
        audio.ontimeupdate = () => {
          if (parsedEnd != null && audio.currentTime >= parsedEnd) {
            audio.pause();
            if (parsedStart != null) {
              audio.currentTime = parsedStart;
            }
            setIsPlayingAudio(false);
            setAudioProgress(0);
            return;
          }
          if (audio.duration) {
            const start = parsedStart ?? 0;
            const end = parsedEnd ?? audio.duration;
            const current = Math.max(0, audio.currentTime - start);
            const total = Math.max(0.1, end - start);
            setAudioProgress(Math.min(100, (current / total) * 100));
          }
        };
        audioRef.current = audio;
      }
      audioRef.current.playbackRate = audioSpeed;
      if (parsedStart != null) {
        if (
          audioRef.current.currentTime < parsedStart ||
          (parsedEnd != null && audioRef.current.currentTime >= parsedEnd)
        ) {
          audioRef.current.currentTime = parsedStart;
        }
      }
      audioRef.current.play().catch(() => {
        fallbackSpeechAudio();
      });
      setIsPlayingAudio(true);
    } else {
      fallbackSpeechAudio();
    }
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
      toast.success(
        audioSpeed === 0.75
          ? `Đang phát chậm (0.75x): "${audioText}"`
          : `Đang phát audio: "${audioText}"`,
        { id: "audio-tts", duration: 1500 }
      );
    } else {
      toast.error("Trình duyệt không hỗ trợ phát âm!");
    }
  };

  const handleReplayAudio = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = parsedStart ?? 0;
      audioRef.current.playbackRate = audioSpeed;
      audioRef.current.play().catch(() => {});
      setIsPlayingAudio(true);
    } else {
      fallbackSpeechAudio();
    }
  };

  const toggleAudioSpeed = () => {
    const nextSpeed = audioSpeed === 1.0 ? 0.75 : 1.0;
    setAudioSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
    toast.success(`Tốc độ nghe: ${nextSpeed}x`, { id: "speed-toggle", duration: 1200 });
  };

  // Dừng audio/video khi unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // 1. GIAO DIỆN AUDIO / LISTENING
  if (isAudio) {
    return (
      <div
        className={cn(
          "w-full rounded-2xl border transition-all duration-200 select-none",
          isPlayingAudio
            ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/15 ring-2 ring-[#5B8267]/20"
            : "border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-2xs",
          compact ? "p-2.5 sm:p-3" : "p-3 sm:p-4"
        )}
      >
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* Nút Play / Pause to tròn nổi bật */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlayAudio}
              className={cn(
                "w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-transform active:scale-95 shadow-xs cursor-pointer",
                isPlayingAudio
                  ? "bg-[#5B8267] text-white animate-pulse"
                  : "bg-[#5B8267] hover:bg-[#4a6b54] text-white"
              )}
              title={isPlayingAudio ? "Tạm dừng phát" : "Nghe câu thoại"}
            >
              {isPlayingAudio ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleReplayAudio}
              className="w-8 h-8 rounded-xl flex items-center justify-center border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/40 transition-colors shadow-2xs cursor-pointer"
              title="Phát lại từ đầu"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Thông tin Audio và Sóng âm */}
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Headphones className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Audio luyện nghe</span>
                <span className="text-[10px] font-mono text-slate-400">
                  {isPlayingAudio ? "Đang phát..." : "Nhấn Play để nghe"}
                </span>
              </div>
              {audioText && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-japanese truncate max-w-[200px] sm:max-w-xs">
                  {audioText}
                </p>
              )}
            </div>
          </div>

          {/* Cột phải: Sóng âm hoạt họa & Nút tốc độ */}
          <div className="flex items-center gap-2 ml-auto">
            {/* Hiệu ứng sóng âm sống động khi audio đang chạy */}
            <div className="flex items-end gap-1 h-5 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
              {[40, 75, 55, 90, 60, 85, 45, 70].map((h, i) => (
                <span
                  key={i}
                  style={{
                    height: isPlayingAudio ? `${h}%` : "30%",
                    transition: "height 0.15s ease",
                    animationDelay: `${i * 0.1}s`,
                  }}
                  className={cn(
                    "w-1 rounded-full",
                    isPlayingAudio ? "bg-[#5B8267] animate-pulse" : "bg-slate-300 dark:bg-slate-600"
                  )}
                />
              ))}
            </div>

            {/* Tốc độ nghe (1.0x / 0.75x cho người mới học) */}
            <button
              type="button"
              onClick={toggleAudioSpeed}
              className={cn(
                "px-2 py-1 rounded-xl text-xs font-bold font-mono border transition-colors cursor-pointer flex items-center gap-1",
                audioSpeed === 0.75
                  ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                  : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]"
              )}
              title="Đổi tốc độ nghe (1.0x / 0.75x)"
            >
              <Gauge className="w-3 h-3 text-[#5B8267]" />
              <span>{audioSpeed}x</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. GIAO DIỆN HÌNH ẢNH / IMAGE CONTEXT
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

  // 3. GIAO DIỆN VIDEO CLIP NGỮ CẢNH
  if (isVideo) {
    const effectiveVideoUrl = videoUrl;
    const effectiveThumb = videoThumbnail || undefined;

    const handleToggleVideoPlay = () => {
      if (!videoRef.current) return;
      if (videoRef.current.paused) {
        if (parsedStart != null) {
          if (
            videoRef.current.currentTime < parsedStart ||
            (parsedEnd != null && videoRef.current.currentTime >= parsedEnd)
          ) {
            videoRef.current.currentTime = parsedStart;
          }
        }
        videoRef.current.play().catch(() => {});
        setIsPlayingVideo(true);
      } else {
        videoRef.current.pause();
        setIsPlayingVideo(false);
      }
    };

    const handleReplayVideoSegment = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!videoRef.current) return;
      videoRef.current.currentTime = parsedStart ?? 0;
      videoRef.current.play().catch(() => {});
      setIsPlayingVideo(true);
    };

    return (
      <div className="w-full flex flex-col items-center select-none">
        <div
          className={cn(
            "relative w-full max-w-md rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-slate-950 shadow-2xs group/vid",
            compact ? "max-h-[125px] sm:max-h-[145px]" : "max-h-[170px] sm:max-h-[200px]"
          )}
        >
          {effectiveVideoUrl ? (
            <video
              ref={videoRef}
              src={effectiveVideoUrl}
              poster={effectiveThumb}
              preload="metadata"
              playsInline
              onLoadedMetadata={() => {
                if (videoRef.current && parsedStart != null) {
                  videoRef.current.currentTime = parsedStart;
                }
              }}
              onTimeUpdate={() => {
                if (!videoRef.current) return;
                if (parsedEnd != null && videoRef.current.currentTime >= parsedEnd) {
                  videoRef.current.pause();
                  if (parsedStart != null) {
                    videoRef.current.currentTime = parsedStart;
                  }
                  setIsPlayingVideo(false);
                }
              }}
              onPlay={() => setIsPlayingVideo(true)}
              onPause={() => setIsPlayingVideo(false)}
              className="w-full h-full object-cover max-h-[150px] sm:max-h-[180px]"
            />
          ) : effectiveThumb ? (
            <img
              src={effectiveThumb}
              alt={videoTitle || "Video thumbnail"}
              className="w-full h-full object-cover max-h-[150px] sm:max-h-[180px]"
            />
          ) : (
            <div className="w-full h-full min-h-[140px] bg-slate-950 flex flex-col items-center justify-center text-slate-500 gap-1.5 p-4">
              <Video className="w-8 h-8 text-[#5B8267]/60" />
              <span className="text-xs font-bold text-slate-300">
                {videoTitle || "Video ngữ cảnh hội thoại"}
              </span>
              {timestamp && (
                <span className="text-[11px] font-mono text-slate-400">
                  Thời điểm: {timestamp}
                </span>
              )}
            </div>
          )}

          {/* Nút Play / Pause giữa video */}
          <div
            className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/40 transition-colors cursor-pointer"
            onClick={handleToggleVideoPlay}
          >
            <button
              type="button"
              className="w-11 h-11 rounded-full bg-[#5B8267]/90 hover:bg-[#5B8267] text-white flex items-center justify-center shadow-lg transition-transform group-hover/vid:scale-110"
              title={isPlayingVideo ? "Tạm dừng video" : "Phát đoạn video ngữ cảnh"}
            >
              {isPlayingVideo ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>
          </div>

          {/* Header Bar của Video Clip (Tên bài & Phân đoạn phát) */}
          <div className="absolute top-2 left-2 right-2 flex items-center justify-between text-[10px] font-bold text-white bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-xl">
            <div className="flex items-center gap-1.5 truncate">
              <Video className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">{videoTitle || "Video ngữ cảnh"}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0 font-mono text-emerald-300">
              {parsedStart != null && parsedEnd != null ? (
                <span>
                  {formatSecondsMmSs(parsedStart)} - {formatSecondsMmSs(parsedEnd)}
                </span>
              ) : timestamp ? (
                <span>{timestamp}</span>
              ) : null}
            </div>
          </div>

          {/* Nút phát lại nhanh phân đoạn chứa từ */}
          {parsedStart != null && (
            <button
              type="button"
              onClick={handleReplayVideoSegment}
              className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-black/65 hover:bg-black/85 text-[10px] font-bold text-white flex items-center gap-1 backdrop-blur-xs cursor-pointer shadow-xs transition-colors"
              title="Phát lại đoạn chứa từ vựng"
            >
              <RotateCcw className="w-2.5 h-2.5 text-emerald-300" />
              <span>Phát lại đoạn</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return null;
}
