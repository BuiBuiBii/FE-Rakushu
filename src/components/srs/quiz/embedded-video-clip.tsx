"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Clock,
  Sparkles,
  Maximize2,
  Bookmark,
} from "lucide-react";
import { QuizOriginContext } from "@/types/srs";

interface EmbeddedVideoClipProps {
  context: QuizOriginContext;
  targetWord?: string;
  autoPlay?: boolean;
}

export function EmbeddedVideoClip({
  context,
  targetWord,
  autoPlay = false,
}: EmbeddedVideoClipProps) {
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(45); // default progress at word location
  const [currentTime, setCurrentTime] = useState<string>(context.timestamp);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const wordToHighlight = targetWord || context.targetWord || "";

  // Playback simulation for immersion practice
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 98) {
            setIsPlaying(false);
            return 45;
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
  }, [isPlaying]);

  const handleTogglePlay = () => {
    // If Web Speech API is available and not muted, speak the Japanese sentence on play
    if (!isPlaying && !isMuted && typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        const utterance = new SpeechSynthesisUtterance(context.savedText.replace(/[「」]/g, ""));
        utterance.lang = "ja-JP";
        utterance.rate = 0.9;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error("Speech synthesis error", err);
      }
    }
    setIsPlaying(!isPlaying);
  };

  const handleReplaySegment = () => {
    setProgress(35);
    setIsPlaying(true);
    if (!isMuted && typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(context.savedText.replace(/[「」]/g, ""));
        utterance.lang = "ja-JP";
        utterance.rate = 0.9;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error("Speech synthesis error", err);
      }
    }
  };

  // Helper to highlight target word in subtitle text
  const renderHighlightedSubtitle = (fullText: string, word: string) => {
    if (!word || !fullText.includes(word)) {
      return <span>{fullText}</span>;
    }

    const parts = fullText.split(word);
    return (
      <span>
        {parts[0]}
        <span className="bg-[#5B8267] text-white px-1.5 py-0.5 rounded-lg font-black shadow-sm mx-0.5">
          {word}
        </span>
        {parts.slice(1).join(word)}
      </span>
    );
  };

  return (
    <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-slate-950 overflow-hidden shadow-md text-white transition-all">
      {/* Video Header Strip */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-semibold text-slate-200 truncate max-w-[280px] sm:max-w-md">
            {context.videoTitle}
          </span>
        </div>

        {/* Timestamp Indicator */}
        <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
          <span className="text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#5B8267]" />
            Mốc thời gian:
          </span>
          <span className="font-bold text-amber-400 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-md">
            {context.timestamp}
          </span>
        </div>
      </div>

      {/* Main Video Screen Container */}
      <div className="relative aspect-video max-h-[340px] w-full bg-black group overflow-hidden flex items-center justify-center">
        {/* Video Thumbnail Frame */}
        {context.videoThumbnail ? (
          <img
            src={context.videoThumbnail}
            alt={context.videoTitle}
            className={`w-full h-full object-cover transition-transform duration-700 select-none ${
              isPlaying ? "scale-105" : "scale-100"
            }`}
          />
        ) : (
          <div className="w-full h-full bg-slate-900 flex items-center justify-center text-slate-500">
            Khung hình video tại {context.timestamp}
          </div>
        )}

        {/* Cinematic Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40 pointer-events-none" />

        {/* Big Center Play / Pause Button Overlay */}
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? "Tạm dừng" : "Phát video"}
          className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/50 hover:bg-[#5B8267]/90 text-white backdrop-blur-md flex items-center justify-center border border-white/20 transition-all duration-300 hover:scale-110 shadow-2xl z-20 group-hover:opacity-100 opacity-90"
        >
          {isPlaying ? (
            <Pause className="w-6 h-6 fill-white" />
          ) : (
            <Play className="w-6 h-6 fill-white ml-0.5" />
          )}
        </button>

        {/* Timestamp Callout Pin on Video */}
        <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 text-xs font-semibold text-emerald-300">
          <Bookmark className="w-3.5 h-3.5 text-[#5B8267] fill-[#5B8267]" />
          <span>Đoạn clip chứa từ vựng đang ôn tập</span>
        </div>

        {/* Subtitle Line Bar Overlaid at Bottom of Video */}
        <div className="absolute bottom-11 inset-x-0 z-20 px-4 flex justify-center text-center pointer-events-none">
          <div className="bg-black/80 backdrop-blur-md border border-white/15 px-4 py-2 rounded-2xl max-w-xl text-sm sm:text-base font-bold text-white shadow-xl">
            {renderHighlightedSubtitle(context.savedText, wordToHighlight)}
          </div>
        </div>

        {/* Video Scrubber & Playback Controls Bar */}
        <div className="absolute bottom-0 inset-x-0 z-30 px-4 py-2.5 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col gap-2">
          {/* Progress Timeline with Marker */}
          <div
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const clickPos = (e.clientX - rect.left) / rect.width;
              setProgress(Math.round(clickPos * 100));
            }}
            className="relative h-1.5 hover:h-2.5 bg-white/25 rounded-full cursor-pointer transition-all group/track"
          >
            {/* Active Played Track */}
            <div
              className="absolute left-0 top-0 h-full bg-[#5B8267] rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />

            {/* Target Word Exact Timestamp Marker on Scrubber */}
            <div
              style={{ left: `45%` }}
              className="absolute -top-1 w-3.5 h-3.5 -ml-1.5 rounded-full bg-amber-400 border-2 border-black shadow-[0_0_8px_rgba(251,191,36,0.8)] z-10 cursor-pointer"
              title={`Mốc xuất hiện từ khóa: ${context.timestamp}`}
            />
          </div>

          {/* Controls: Play, Replay 5s, Audio Toggle, Timestamp */}
          <div className="flex items-center justify-between text-xs text-slate-300">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="hover:text-white transition-colors"
                title={isPlaying ? "Tạm dừng" : "Phát"}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handleReplaySegment}
                className="flex items-center gap-1 hover:text-white transition-colors text-[11px] font-semibold text-slate-300 bg-white/10 px-2 py-0.5 rounded-lg hover:bg-white/20"
                title="Phát lại đoạn 5s"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Phát lại phân đoạn</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                className="hover:text-white transition-colors ml-1"
                title={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              </button>
            </div>

            {/* Current Timestamp Display */}
            <div className="font-mono text-[11px] text-slate-400 flex items-center gap-1.5">
              <span>Đoạn clip:</span>
              <span className="font-bold text-white bg-white/10 px-2 py-0.5 rounded">
                {context.timestamp} / 12:40
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

