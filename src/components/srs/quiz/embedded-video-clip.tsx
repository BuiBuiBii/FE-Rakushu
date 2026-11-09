"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { QuizOriginContext, VideoContextClip } from "@/types/srs";

export interface EmbeddedVideoClipProps {
  context?: QuizOriginContext;
  clip?: VideoContextClip;
  targetWord?: string;
  autoPlay?: boolean;
  minimalControls?: boolean;
  hideCenterPlayButton?: boolean;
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
  minimalControls = false,
  hideCenterPlayButton = false,
}: EmbeddedVideoClipProps) {
  // Khi ở chế độ minimalControls hoặc bật hideCenterPlayButton: Ẩn nút Play to ở giữa video
  const shouldHideCenterPlay = hideCenterPlayButton || minimalControls;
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
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<string>("1.0x");
  const [isCinematic, setIsCinematic] = useState<boolean>(false);
  const [showTranslation, setShowTranslation] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasVideoError, setHasVideoError] = useState<boolean>(false);
  const [currentPlaybackTime, setCurrentPlaybackTime] = useState<number>(startTime);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const useRealVideo = Boolean(videoUrl && !hasVideoError);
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

  // Đồng bộ âm lượng và tắt tiếng với thẻ <video>
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = isMuted ? 0 : volume;
      videoRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  // Lắng nghe sự kiện Fullscreen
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

  // Tua lùi / tiến trong phạm vi đoạn trích
  const handleSkip = (secondsDelta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const duration = Math.max(0.1, endTime - startTime);
    const newTime = Math.max(startTime, Math.min(endTime, currentPlaybackTime + secondsDelta));
    if (useRealVideo && videoRef.current) {
      videoRef.current.currentTime = newTime;
    }
    setCurrentPlaybackTime(newTime);
    const pct = Math.min(100, Math.max(0, ((newTime - startTime) / duration) * 100));
    setProgress(pct);
  };

  // Render phụ đề bên ngoài video và bôi đậm từ vựng (dùng startTokenIndex/endTokenIndex hoặc targetWord)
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
        <div className="space-y-0.5 text-center">
          <p className="text-xs sm:text-sm md:text-[15px] font-bold text-slate-900 dark:text-white tracking-wide leading-snug">
            {text}
          </p>
          {showTranslation && translatedSentence && (
            <p className="text-xs text-slate-500 dark:text-slate-400 font-normal leading-snug">
              {translatedSentence}
            </p>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-0.5 text-center">
        <p className="text-xs sm:text-sm md:text-[15px] font-bold text-slate-900 dark:text-white tracking-wide leading-snug">
          {before}
          <span className="bg-[#5B8267] text-white px-2 py-0.5 rounded-md font-black shadow-2xs mx-1 inline-block">
            {highlighted}
          </span>
          {after}
        </p>
        {showTranslation && translatedSentence && (
          <p className="text-xs text-slate-500 dark:text-slate-400 font-normal leading-snug">
            {translatedSentence}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className={cn("flex flex-col select-none", minimalControls ? "gap-1.5" : "gap-2.5")}>
      {/* Khung phát Video */}
      <div
        ref={containerRef}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={cn(
          "relative aspect-video w-full rounded-2xl border bg-black overflow-hidden text-white transition-all duration-300 group",
          minimalControls
            ? "max-h-[165px] sm:max-h-[175px]"
            : "max-h-[360px] sm:max-h-[400px] lg:max-h-[430px]",
          isCinematic
            ? "shadow-[0_20px_60px_rgba(0,0,0,0.85)] border-gray-800 ring-1 ring-white/10"
            : "border-slate-200/90 dark:border-slate-800 shadow-sm"
        )}
      >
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
            className="w-full h-full object-fill bg-black cursor-pointer select-none"
          />
        ) : videoThumbnail ? (
          <img
            src={videoThumbnail}
            alt={videoTitle}
            onClick={handleTogglePlay}
            className="w-full h-full object-fill select-none cursor-pointer"
          />
        ) : (
          <div
            onClick={handleTogglePlay}
            className="w-full h-full bg-slate-900 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            Khung hình video tại {timestamp}
          </div>
        )}

        {/* Glassmorphic Center Play/Pause Indicator (Shown when paused and not hidden) */}
        {!shouldHideCenterPlay && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePlay();
            }}
            aria-label="Phát video"
            title={isPlaying ? "Tạm dừng" : "Phát video"}
            className={cn(
              "absolute inset-0 m-auto w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center z-25 transition-all duration-300 cursor-pointer",
              "bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/40 shadow-[0_8px_32px_rgba(0,0,0,0.4)] text-white hover:scale-110 active:scale-95",
              isPlaying ? "opacity-0 pointer-events-none scale-90" : "opacity-100 scale-100"
            )}
          >
            <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-white text-white ml-1 filter drop-shadow-md" />
          </button>
        )}

        {/* Subtle Gradient Overlay for Control Bar (Ẩn khi minimalControls để không che nửa video) */}
        {!minimalControls && (
          <div
            className={cn(
              "absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none z-20 transition-opacity duration-300",
              !isPlaying || isHovered ? "opacity-100" : "opacity-0"
            )}
          />
        )}

        {/* Video Control Bar (Được thu gọn nhỏ và mỏng khi minimalControls để không che khuất khung hình video) */}
        <div
          className={cn(
            "absolute bottom-0 left-0 w-full z-30 flex flex-col transition-opacity duration-300",
            minimalControls
              ? "p-2 pt-4 bg-gradient-to-t from-black/85 via-black/40 to-transparent gap-1"
              : "p-3 sm:p-3.5 bg-gradient-to-t from-black/95 via-black/60 to-transparent gap-2",
            !isPlaying || isHovered ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          {/* Progress Bar with Scrubber in Matcha green (#5B8267) */}
          <div
            onClick={handleScrubberClick}
            className={cn(
              "relative rounded-full cursor-pointer group/progress transition-all duration-150",
              minimalControls
                ? "h-1 hover:h-1.5 bg-white/30"
                : "h-2 hover:h-2.5 bg-white/25"
            )}
            title="Tua đến vị trí"
          >
            {/* Filled Progress */}
            <div
              className="absolute top-0 left-0 h-full bg-[#5B8267] rounded-full shadow-[0_0_12px_rgba(91,130,103,0.8)]"
              style={{ width: `${progress}%` }}
            />
            {/* Scrubber Knob */}
            <div
              className={cn(
                "absolute top-1/2 -translate-y-1/2 bg-white rounded-full border-[#5B8267] shadow-md transition-transform",
                minimalControls
                  ? "-ml-1.5 w-3 h-3 border"
                  : "-ml-2 w-4 h-4 border-2 group-hover/progress:scale-125"
              )}
              style={{ left: `${progress}%` }}
            />
          </div>

          {/* Action Row */}
          <div
            className={cn(
              "flex items-center text-white text-xs",
              minimalControls ? "justify-center pt-0.5" : "justify-between pt-1"
            )}
          >
            {/* Controls: SkipBack + Play/Pause + SkipForward */}
            <div
              className={cn(
                "flex items-center",
                minimalControls ? "space-x-2.5" : "space-x-2 sm:space-x-3"
              )}
            >
              {/* Skip Back / Replay Segment */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleReplaySegment();
                }}
                className={cn(
                  "flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer",
                  minimalControls ? "w-6 h-6" : "w-8 h-8"
                )}
                title="Tua về đầu đoạn trích"
              >
                <SkipBack className={cn("fill-current", minimalControls ? "w-3 h-3" : "w-4 h-4")} />
              </button>

              {/* Main Play/Pause Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleTogglePlay();
                }}
                className={cn(
                  "flex items-center justify-center rounded-full bg-[#5B8267] hover:bg-[#476852] text-white shadow-md transition-all transform hover:scale-105 active:scale-95 cursor-pointer",
                  minimalControls ? "w-7 h-7" : "w-9 h-9"
                )}
                title={isPlaying ? "Tạm dừng" : "Phát"}
              >
                {isPlaying ? (
                  <Pause className={cn("fill-current", minimalControls ? "w-3.5 h-3.5" : "w-4 h-4")} />
                ) : (
                  <Play className={cn("fill-current", minimalControls ? "w-3.5 h-3.5 ml-0.5" : "w-4 h-4 ml-0.5")} />
                )}
              </button>

              {/* Skip Forward */}
              <button
                type="button"
                onClick={(e) => handleSkip(2, e)}
                className={cn(
                  "flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white cursor-pointer",
                  minimalControls ? "w-6 h-6" : "w-8 h-8"
                )}
                title="Tiến 2s"
              >
                <SkipForward className={cn("fill-current", minimalControls ? "w-3 h-3" : "w-4 h-4")} />
              </button>

              {!minimalControls && (
                <>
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
                    {formatSeconds(currentPlaybackTime)} / {formatSeconds(endTime)}
                  </div>
                </>
              )}
            </div>

            {/* Right Controls: Lights Out + Subtitle Toggle + Speed + Fullscreen (Chỉ hiển thị khi KHÔNG dùng minimalControls) */}
            {!minimalControls && (
              <div className="flex items-center space-x-1.5 sm:space-x-2.5">
                {/* Cinematic Lights Out Toggle Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsCinematic((prev) => !prev);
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
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowTranslation((prev) => !prev);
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
            )}
          </div>
        </div>
      </div>

      {/* Khung Phụ đề Câu thoại (Chỉ hiển thị khi KHÔNG dùng minimalControls) */}
      {!minimalControls && originalSentence && (
        <div className="w-full px-4 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-800">
          {renderHighlightedSubtitle()}
        </div>
      )}
    </div>
  );
}
