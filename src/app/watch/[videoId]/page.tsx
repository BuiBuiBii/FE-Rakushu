"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MOCK_WATCH_VIDEO } from "@/services/watch-data";
import { WordToken, WatchTabType } from "@/types/watch";
import { VideoPlayer } from "@/components/watch/video-player";
import { SubtitleDisplay } from "@/components/watch/subtitle-display";
import { ContextualPanel } from "@/components/watch/contextual-panel";
import { cn } from "@/lib/utils";

interface WatchPageProps {
  params: {
    videoId: string;
  };
}

export default function WatchVideoPage({ params }: WatchPageProps) {
  const [isCinematic, setIsCinematic] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeSubtitleId, setActiveSubtitleId] = useState<string>("sub-2"); // Default active: 05:34
  const [selectedToken, setSelectedToken] = useState<WordToken | null>(null);
  const [activeTab, setActiveTab] = useState<WatchTabType>("transcript");

  const video = MOCK_WATCH_VIDEO;

  // Currently active subtitle item based on activeSubtitleId
  const currentSubtitle = useMemo(() => {
    return (
      video.subtitles.find((sub) => sub.id === activeSubtitleId) ||
      video.subtitles[0]
    );
  }, [video.subtitles, activeSubtitleId]);

  const handleSeekSubtitle = (timeInSeconds: number, subtitleId: string) => {
    setActiveSubtitleId(subtitleId);
    setSelectedToken(null);
  };

  // Keyboard shortcuts for immersive shadowing practice
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;

      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        setIsCinematic((prev) => !prev);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const currentIndex = video.subtitles.findIndex(
          (s) => s.id === activeSubtitleId
        );
        if (currentIndex < video.subtitles.length - 1) {
          setActiveSubtitleId(video.subtitles[currentIndex + 1].id);
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const currentIndex = video.subtitles.findIndex(
          (s) => s.id === activeSubtitleId
        );
        if (currentIndex > 0) {
          setActiveSubtitleId(video.subtitles[currentIndex - 1].id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [video.subtitles, activeSubtitleId]);

  return (
    <div className="relative w-full h-screen overflow-hidden flex flex-col p-3 bg-[#f8fafc] text-[#0f172a] select-none">
      {/* 1. Top Row: Back Navigation & Video Title */}
      <div className="flex items-center gap-3 mb-2 py-1 flex-shrink-0 z-10">
        <Link
          href="/video_library"
          className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-gray-200 text-gray-700 transition-colors flex-shrink-0"
          title="Quay lại Kho video"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-sm font-semibold text-gray-900 truncate leading-tight">
          {video.title}
        </h1>
      </div>

      {/* 2. Split Layout: Player & Subtitles (Left) vs Contextual Learning Panel (Right) */}
      <div className="flex-1 flex flex-col md:flex-row gap-4 min-h-0 relative">
        {/* Left Section: Video Player + Below-Player Furigana Subtitles */}
        <div
          className={cn(
            "flex-1 flex flex-col min-w-0 transition-all duration-300 relative h-full overflow-hidden",
            isCinematic ? "z-50" : "z-10"
          )}
        >
          {/* 16:9 Video Container */}
          <VideoPlayer
            thumbnail={video.thumbnail}
            currentTimeStr={currentSubtitle.timestamp}
            durationStr={video.duration}
            progressPercent={35}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((prev) => !prev)}
            isCinematic={isCinematic}
            onToggleCinematic={() => setIsCinematic((prev) => !prev)}
          />

          {/* Interactive Furigana Subtitle Area Below Player */}
          <SubtitleDisplay
            currentSubtitle={currentSubtitle}
            isCinematic={isCinematic}
            selectedTokenId={selectedToken?.id}
            onSelectToken={(token) => {
              setSelectedToken(token);
              setActiveTab("notes"); // Tự động chuyển thẳng sang tab GIẢI THÍCH & GHI CHÚ
            }}
          />

          {/* Keyboard Shortcuts Hint Bar for Shadowing Practice */}
          <div
            className={cn(
              "hidden md:flex items-center justify-center gap-3 py-1 text-[11px] font-medium transition-colors select-none",
              isCinematic ? "text-slate-400" : "text-slate-400"
            )}
          >
            <span>Phím tắt:</span>
            <span className="px-1.5 py-0.5 bg-slate-200/60 dark:bg-slate-800 rounded text-[10px] font-mono text-slate-700 dark:text-slate-300">
              Space
            </span>
            <span>Phát/Dừng</span>
            <span>•</span>
            <span className="px-1.5 py-0.5 bg-slate-200/60 dark:bg-slate-800 rounded text-[10px] font-mono text-slate-700 dark:text-slate-300">
              L
            </span>
            <span>Lights Out</span>
            <span>•</span>
            <span className="px-1.5 py-0.5 bg-slate-200/60 dark:bg-slate-800 rounded text-[10px] font-mono text-slate-700 dark:text-slate-300">
              ← / →
            </span>
            <span>Chuyển câu</span>
          </div>
        </div>

        {/* Right Section: Contextual Learning Panel (Behind dark overlay in cinematic mode) */}
        <ContextualPanel
          subtitles={video.subtitles}
          activeSubtitleId={activeSubtitleId}
          onSeekSubtitle={handleSeekSubtitle}
          selectedToken={selectedToken}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
      </div>

      {/* 3. Full Screen Dark Overlay (z-40): Dims background, header, left sidebar and right panel */}
      <div
        className={cn(
          "fixed inset-0 bg-black/95 z-40 transition-opacity duration-300",
          isCinematic ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setIsCinematic(false)}
        title="Nhấp vào vùng tối để bật đèn lại"
      />
    </div>
  );
}
