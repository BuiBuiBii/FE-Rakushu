"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Clock,
} from "lucide-react";
import { QuizOriginContext, VideoContextClip } from "@/types/srs";

export interface EmbeddedVideoClipProps {
  context?: QuizOriginContext;
  clip?: VideoContextClip;
  targetWord?: string;
  autoPlay?: boolean;
}

function formatSeconds(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function EmbeddedVideoClip({
  context,
  clip,
  targetWord,
  autoPlay = false,
}: EmbeddedVideoClipProps) {
  // Resolve clip data from either clip prop or context prop
  const videoUrl = clip?.videoUrl || context?.videoSrc || "";
  const videoTitle = clip?.videoTitle || context?.videoTitle || "Video bài học";
  const videoThumbnail = clip?.videoThumbnail || context?.videoThumbnail || "";
  const timestamp = clip?.timestamp || context?.timestamp || "00:00";
  const startTime = clip?.startTimeSeconds ?? (context?.timestampSeconds ?? 0);
  const endTime =
    clip?.endTimeSeconds ??
    (startTime > 0 ? startTime + 5 : 5);

  const originalSentence =
    clip?.originalSentence ||
    clip?.subtitleJp ||
    context?.savedText ||
    "";
  const translatedSentence =
    clip?.translatedSentence ||
    clip?.sentenceVi ||
    "";
  const startTokenIndex = clip?.startTokenIndex;
  const endTokenIndex = clip?.endTokenIndex;
  const wordToHighlight = targetWord || context?.targetWord || "";

  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasVideoError, setHasVideoError] = useState<boolean>(false);
  const [currentPlaybackTime, setCurrentPlaybackTime] = useState<number>(startTime);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const useRealVideo = Boolean(videoUrl && !hasVideoError);

  // 1. Quản lý trạng thái Real HTML5 Video
  useEffect(() => {
    const video = videoRef.current;
    if (!useRealVideo || !video) return;

    video.currentTime = startTime;
    setCurrentPlaybackTime(startTime);
    setProgress(0);

    if (autoPlay) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => {
            // Autoplay bị trình duyệt chặn (cần user interaction)
            setIsPlaying(false);
          });
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [videoUrl, startTime, endTime, autoPlay, useRealVideo]);

  // Lắng nghe cập nhật thời gian từ thẻ <video>
  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const curr = video.currentTime;
    setCurrentPlaybackTime(curr);

    const duration = Math.max(0.1, endTime - startTime);
    const elapsed = Math.max(0, curr - startTime);
    const pct = Math.min(100, Math.max(0, (elapsed / duration) * 100));
    setProgress(pct);

    // Khi phát hết câu thoại (chạm mốc endTimeSeconds): Dừng lại, KHÔNG tự động lặp lại
    if (curr >= endTime) {
      video.pause();
      video.currentTime = startTime;
      setIsPlaying(false);
      setProgress(100);
    } else if (curr < startTime - 0.5) {
      video.currentTime = startTime;
    }
  }, [startTime, endTime]);

  // 2. Quản lý Fallback Simulation khi không có video thật hoặc lỗi S3
  useEffect(() => {
    if (useRealVideo) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 98) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 2;
        });
      }, 150);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, useRealVideo]);

  // Bật/tắt Play/Pause
  const handleTogglePlay = () => {
    if (useRealVideo && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }

    // Fallback: Web Speech API phát âm câu tiếng Nhật
    if (!isPlaying && !isMuted && typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        const cleanText = originalSentence.replace(/[「」]/g, "");
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = "ja-JP";
        utterance.rate = 0.9;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error("Speech synthesis error", err);
      }
    }
    setIsPlaying(!isPlaying);
  };

  // Tua lại đầu đoạn clip
  const handleReplaySegment = () => {
    if (useRealVideo && videoRef.current) {
      videoRef.current.currentTime = startTime;
      videoRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
      setProgress(0);
      return;
    }

    setProgress(0);
    setIsPlaying(true);
    if (!isMuted && typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const cleanText = originalSentence.replace(/[「」]/g, "");
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = "ja-JP";
        utterance.rate = 0.9;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error("Speech synthesis error", err);
      }
    }
  };

  // Tua thanh tiến độ khi click
  const handleScrubberClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));

    if (useRealVideo && videoRef.current) {
      const duration = Math.max(0.1, endTime - startTime);
      const targetSec = startTime + clickRatio * duration;
      videoRef.current.currentTime = targetSec;
      setProgress(clickRatio * 100);
      setCurrentPlaybackTime(targetSec);
      if (!isPlaying) {
        videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
      return;
    }

    setProgress(Math.round(clickRatio * 100));
  };

  // Bật/tắt Âm thanh
  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  // Render phụ đề và bôi đậm từ vựng (dùng startTokenIndex/endTokenIndex hoặc targetWord)
  const renderHighlightedSubtitle = () => {
    const text = originalSentence;
    if (!text) return null;

    let before = "";
    let highlighted = "";
    let after = "";

    // 1. Bôi đậm theo startTokenIndex và endTokenIndex nếu có
    if (
      typeof startTokenIndex === "number" &&
      typeof endTokenIndex === "number" &&
      endTokenIndex > startTokenIndex &&
      endTokenIndex <= text.length
    ) {
      before = text.slice(0, startTokenIndex);
      highlighted = text.slice(startTokenIndex, endTokenIndex);
      after = text.slice(endTokenIndex);
    } else if (wordToHighlight && text.includes(wordToHighlight)) {
      // 2. Fallback bôi đậm theo chuỗi từ vựng
      const idx = text.indexOf(wordToHighlight);
      before = text.slice(0, idx);
      highlighted = wordToHighlight;
      after = text.slice(idx + wordToHighlight.length);
    } else {
      return (
        <div className="space-y-1 text-center">
          <p className="text-sm sm:text-base font-bold text-white tracking-wide">{text}</p>
          {translatedSentence && (
            <p className="text-xs sm:text-sm text-slate-300 font-normal">{translatedSentence}</p>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-0.5 sm:space-y-1 text-center">
        <p className="text-xs sm:text-sm md:text-base font-bold text-white tracking-wide leading-snug">
          {before}
          <span className="bg-[#5B8267] text-white px-1.5 py-0.5 rounded font-black shadow-sm mx-1 inline-block">
            {highlighted}
          </span>
          {after}
        </p>
        {translatedSentence && (
          <p className="text-[11px] sm:text-xs text-slate-300 font-normal leading-normal">{translatedSentence}</p>
        )}
      </div>
    );
  };

  return (
    <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-slate-950 overflow-hidden shadow-md text-white transition-all">
      {/* Video Header Strip */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-semibold text-slate-200 truncate max-w-[280px] sm:max-w-md">
            {videoTitle}
          </span>
        </div>

        {/* Timestamp Indicator */}
        <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
          <span className="text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#5B8267]" />
            Mốc trích đoạn:
          </span>
          <span className="font-bold text-amber-400 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-md">
            {formatSeconds(startTime)} - {formatSeconds(endTime)}
          </span>
        </div>
      </div>

      {/* Main Video Screen Container */}
      <div className="relative aspect-video max-h-[340px] sm:max-h-[380px] md:max-h-[410px] w-full bg-black group overflow-hidden flex items-center justify-center">
        {/* Real HTML5 Video Player */}
        {useRealVideo ? (
          <video
            ref={videoRef}
            src={videoUrl}
            poster={videoThumbnail || undefined}
            playsInline
            disablePictureInPicture
            controlsList="nodownload noplaybackrate nofullscreen noremoteplayback"
            onContextMenu={(e) => e.preventDefault()}
            muted={isMuted}
            onClick={handleTogglePlay}
            onTimeUpdate={handleTimeUpdate}
            onError={() => setHasVideoError(true)}
            className="w-full h-full object-contain bg-black cursor-pointer"
          />
        ) : videoThumbnail ? (
          <img
            src={videoThumbnail}
            alt={videoTitle}
            onClick={handleTogglePlay}
            className={`w-full h-full object-cover transition-transform duration-700 select-none cursor-pointer ${
              isPlaying ? "scale-105" : "scale-100"
            }`}
          />
        ) : (
          <div
            onClick={handleTogglePlay}
            className="w-full h-full bg-slate-900 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            Khung hình video tại {timestamp}
          </div>
        )}

        {/* Cinematic Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40 pointer-events-none" />

        {/* Center Play Button Overlay (chỉ hiện khi tạm dừng) */}
        {!isPlaying && (
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label="Phát video"
            className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/60 hover:bg-[#5B8267] text-white backdrop-blur-md flex items-center justify-center border border-white/20 transition-all duration-300 hover:scale-110 shadow-2xl z-20 cursor-pointer active:scale-95"
          >
            <Play className="w-6 h-6 fill-white ml-0.5" />
          </button>
        )}

        {/* Subtitle Line Bar Overlaid at Bottom of Video */}
        <div className="absolute bottom-11 sm:bottom-12 inset-x-0 z-20 px-3 sm:px-4 flex justify-center pointer-events-none">
          <div className="bg-black/80 backdrop-blur-md border border-white/15 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl max-w-2xl shadow-xl">
            {renderHighlightedSubtitle()}
          </div>
        </div>

        {/* Video Scrubber & Playback Controls Bar */}
        <div className="absolute bottom-0 inset-x-0 z-30 px-4 py-2 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col gap-1.5">
          {/* Progress Timeline with Marker */}
          <div
            onClick={handleScrubberClick}
            className="relative h-1.5 hover:h-2.5 bg-white/25 rounded-full cursor-pointer transition-all group/track"
          >
            {/* Active Played Track */}
            <div
              className="absolute left-0 top-0 h-full bg-[#5B8267] rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />

            {/* Target Word Exact Timestamp Marker on Scrubber */}
            <div
              style={{ left: `${Math.min(96, Math.max(4, progress))}%` }}
              className="absolute -top-1 w-3.5 h-3.5 -ml-1.5 rounded-full bg-amber-400 border-2 border-black shadow-[0_0_8px_rgba(251,191,36,0.8)] z-10 cursor-pointer"
              title={`Mốc hiện tại: ${formatSeconds(currentPlaybackTime)}`}
            />
          </div>

          {/* Controls: Play, Replay, Audio Toggle, Timestamp */}
          <div className="flex items-center justify-between text-xs text-slate-300">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="hover:text-white transition-colors cursor-pointer"
                title={isPlaying ? "Tạm dừng" : "Phát"}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handleReplaySegment}
                className="flex items-center gap-1 hover:text-white transition-colors text-[11px] font-semibold text-slate-300 bg-white/10 px-2 py-0.5 rounded-lg hover:bg-white/20 cursor-pointer"
                title="Phát lại đoạn trích"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Phát lại</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className="hover:text-white transition-colors ml-1 cursor-pointer"
                title={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                )}
              </button>
            </div>

            {/* Current Timestamp Display */}
            <div className="font-mono text-[11px] text-slate-400 flex items-center gap-1.5">
              <span>Đoạn clip:</span>
              <span className="font-bold text-white bg-white/10 px-2 py-0.5 rounded">
                {formatSeconds(currentPlaybackTime)} / {formatSeconds(endTime)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
