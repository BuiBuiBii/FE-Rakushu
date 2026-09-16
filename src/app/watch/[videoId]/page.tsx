"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MOCK_WATCH_VIDEO } from "@/services/watch-data";
import { WordToken } from "@/types/watch";
import { VideoPlayer } from "@/components/watch/video-player";
import { SubtitleDisplay } from "@/components/watch/subtitle-display";
import { ContextualPanel } from "@/components/watch/contextual-panel";
import { cn } from "@/lib/utils";

export default function WatchVideoPage() {
  const [isCinematic, setIsCinematic] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeSubtitleId, setActiveSubtitleId] = useState<string>("sub-2"); // Default active: 05:34
  const [selectedToken, setSelectedToken] = useState<WordToken | null>(null);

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
            onSelectToken={(token) => setSelectedToken(token)}
          />
        </div>

        {/* Right Section: Contextual Learning Panel (Behind dark overlay in cinematic mode) */}
        <ContextualPanel
          subtitles={video.subtitles}
          activeSubtitleId={activeSubtitleId}
          onSeekSubtitle={handleSeekSubtitle}
          selectedToken={selectedToken}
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
