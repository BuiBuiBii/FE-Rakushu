"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Repeat,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Check,
  Film,
  Sparkles,
  Clapperboard,
  Tv,
} from "lucide-react";
import { ImmersionFlashcard, SM2Grade, VideoContextClip } from "@/types/srs";

interface ImmersionVideoStudioProps {
  card: ImmersionFlashcard;
  currentIndex: number;
  totalCards: number;
  completedCount: number;
  onPrevious: () => void;
  onNext: () => void;
  onRate: (grade: SM2Grade) => void;
}

/**
 * Helper: Đánh dấu (highlight) từ khóa mục tiêu trong câu Romaji hoặc câu dịch tiếng Việt
 * tạo sự đồng bộ thẩm mỹ với các ô badge ở dòng tiếng Nhật trên đầu.
 */
function renderHighlightedText(
  fullText: string,
  searchPhrases: string[],
  extraHighlightClass?: string
): React.ReactNode {
  if (!fullText) return fullText;

  const validPhrases = searchPhrases
    .map((p) => p.trim())
    .filter((p) => p.length >= 2)
    .sort((a, b) => b.length - a.length);

  if (validPhrases.length === 0) return fullText;

  const escaped = validPhrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");

  const parts = fullText.split(regex);
  if (parts.length <= 1) return fullText;

  return parts.map((part, idx) => {
    const isMatch = validPhrases.some(
      (phrase) => phrase.toLowerCase() === part.toLowerCase()
    );
    if (isMatch) {
      return (
        <span
          key={idx}
          className={`inline-flex items-center px-1.5 py-0.5 rounded-md border border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 font-bold mx-0.5 align-middle ${
            extraHighlightClass || ""
          }`}
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

export const ImmersionVideoStudio: React.FC<ImmersionVideoStudioProps> = ({
  card,
  currentIndex,
  totalCards,
  completedCount,
  onPrevious,
  onNext,
  onRate,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<"0.75x" | "1.0x">("0.75x");
  const [isMuted, setIsMuted] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showGrammarTip, setShowGrammarTip] = useState(false);
  const [progressPercent, setProgressPercent] = useState(38);
  const [selectedClipIndex, setSelectedClipIndex] = useState(0);

  // Normalize clips collection from card
  const clips: VideoContextClip[] = useMemo(() => {
    if (card.videoClips && card.videoClips.length > 0) {
      return card.videoClips;
    }
    // Fallback if no collection defined
    return [
      {
        id: `${card.id}-default`,
        videoTitle: card.videoTitle,
        seriesTitle: card.videoTitle.split("·")[0]?.trim() || "Anime",
        episode: card.videoTitle.split("·")[1]?.trim() || "",
        videoThumbnail: card.videoThumbnail,
        sourceType: "anime",
        clipInterval: card.clipInterval,
        timestamp: card.timestamp,
        loopStart: card.loopStart,
        loopEnd: card.loopEnd,
        subtitleJp: card.subtitleJp,
        sentenceTokens: card.sentenceTokens,
        sentenceRomaji: card.sentenceRomaji,
        sentenceVi: card.sentenceVi,
        grammarPoint: card.grammarPoint,
      },
    ];
  }, [card]);

  // Current active clip
  const activeClip = useMemo(() => {
    return clips[selectedClipIndex] || clips[0];
  }, [clips, selectedClipIndex]);

  // Danh sách các từ khóa mục tiêu để đánh dấu trong câu Romaji
  const romajiCandidates = useMemo(() => {
    const set = new Set<string>();
    if (card.romaji) {
      set.add(card.romaji.trim());
      const parts = card.romaji.split(/[-–—/]/);
      parts.forEach((p) => {
        if (p.trim().length >= 3) set.add(p.trim());
      });
      if (card.romaji.toLowerCase().endsWith("eru") || card.romaji.toLowerCase().endsWith("iru")) {
        set.add(card.romaji.slice(0, -2).trim());
      } else if (card.romaji.toLowerCase().endsWith("u")) {
        set.add(card.romaji.slice(0, -1).trim());
      }
    }
    return Array.from(set).filter((s) => s.length >= 2).sort((a, b) => b.length - a.length);
  }, [card.romaji]);

  // Danh sách các cụm từ nghĩa mục tiêu để đánh dấu trong câu dịch tiếng Việt
  const viCandidates = useMemo(() => {
    const set = new Set<string>();
    if (card.meaning) {
      set.add(card.meaning.trim());
      const noParens = card.meaning.replace(/\([^)]*\)/g, "").trim();
      if (noParens) set.add(noParens);

      const parts = card.meaning.split(/[;,/]/);
      parts.forEach((part) => {
        const cleaned = part.replace(/\([^)]*\)/g, "").trim();
        if (cleaned.length >= 2) {
          set.add(cleaned);
        }
        const words = cleaned.split(/\s+/);
        if (words.length > 1) {
          for (let i = 0; i < words.length; i++) {
            for (let j = i + 2; j <= words.length; j++) {
              const sub = words.slice(i, j).join(" ").trim();
              if (sub.length >= 3) set.add(sub);
            }
          }
        }
      });
    }
    return Array.from(set).filter((s) => s.length >= 2).sort((a, b) => b.length - a.length);
  }, [card.meaning]);

  // Play audio using Web Speech API
  const speakJapanese = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "ja-JP";
      utterance.rate = playbackSpeed === "0.75x" ? 0.8 : 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Reset states when card changes
  useEffect(() => {
    setIsPlaying(false);
    setIsSaved(false);
    setShowGrammarTip(false);
    setProgressPercent(35);
    setSelectedClipIndex(0);
  }, [card.id]);

  // Switch clip handler
  const handleSelectClip = (index: number) => {
    setSelectedClipIndex(index);
    setIsPlaying(false);
    setProgressPercent(25);
  };

  const handlePrevClip = () => {
    if (selectedClipIndex > 0) {
      handleSelectClip(selectedClipIndex - 1);
    }
  };

  const handleNextClip = () => {
    if (selectedClipIndex < clips.length - 1) {
      handleSelectClip(selectedClipIndex + 1);
    }
  };

  // Simulate playback loop
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying) {
      timer = setInterval(() => {
        setProgressPercent((prev) => {
          if (prev >= 90) return 15;
          return prev + 4;
        });
      }, 300);
    }
    return () => clearInterval(timer);
  }, [isPlaying]);

  return (
    <div className="flex-1 w-full min-w-0 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col space-y-3.5">
      {/* 1. Word Header (Centered) */}
      <div className="text-center space-y-1">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          {card.romaji}
        </h1>
        <div className="flex items-center justify-center gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
          <span className="font-bold text-slate-800 dark:text-slate-100">
            {card.word}
          </span>
          <span className="text-slate-300 dark:text-slate-600">•</span>
          <span>{card.meaning}</span>
          <span className="text-slate-300 dark:text-slate-600">•</span>
          <button
            type="button"
            onClick={() => speakJapanese(card.word)}
            className="inline-flex items-center gap-1 text-[#5B8267] dark:text-emerald-400 hover:underline font-semibold"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Nghe từ</span>
          </button>
        </div>
      </div>

      {/* 2. Video Player Frame (Wide & Prominent) */}
      <div className="w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-md flex flex-col relative group">
        {/* Top Video Header Overlay */}
        <div className="px-4 py-2.5 bg-gradient-to-b from-black/85 to-transparent flex items-center justify-between text-xs text-slate-200 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="font-semibold text-xs tracking-wide truncate">
              {activeClip.videoTitle}
            </span>
            {activeClip.characterSpeaker && (
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] bg-white/15 text-slate-200 font-medium shrink-0">
                Nhân vật: {activeClip.characterSpeaker}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              className="p-1 rounded hover:bg-white/10 text-slate-300 transition-colors"
              title="Lặp lại phân đoạn"
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setPlaybackSpeed((prev) => (prev === "0.75x" ? "1.0x" : "0.75x"))
              }
              className="px-2 py-0.5 rounded text-[11px] font-bold bg-white/15 hover:bg-white/25 text-white backdrop-blur-xs transition-colors"
            >
              {playbackSpeed}
            </button>
          </div>
        </div>

        {/* Video Canvas Scene */}
        <div className="relative w-full aspect-video max-h-[260px] sm:max-h-[300px] lg:max-h-[320px] bg-black overflow-hidden flex items-center justify-center">
          <img
            src={activeClip.videoThumbnail}
            alt={card.word}
            className="w-full h-full object-cover opacity-85 group-hover:scale-102 transition-transform duration-500"
          />

          {/* Vignette Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40 pointer-events-none" />

          {/* Center Play / Pause button */}
          <button
            type="button"
            onClick={() => {
              setIsPlaying(!isPlaying);
              if (!isPlaying) {
                speakJapanese(activeClip.sentenceRomaji);
              }
            }}
            className="absolute z-10 w-12 h-12 rounded-full bg-[#5B8267] hover:bg-[#4d6f57] text-white flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-white" />
            ) : (
              <Play className="w-5 h-5 fill-white ml-0.5" />
            )}
          </button>

          {/* Subtitle Overlay Bar (Dynamic tokens for active clip) */}
          <div className="absolute bottom-3 left-4 right-4 z-10 text-center pointer-events-none">
            <div className="inline-block px-4 py-2 rounded-xl bg-black/85 backdrop-blur-md border border-white/15 text-xs sm:text-sm text-slate-100 tracking-wide shadow-xl max-w-xl">
              {activeClip.sentenceTokens.map((token, idx) => {
                if (token.isTargetWord) {
                  return (
                    <span
                      key={idx}
                      className="text-emerald-400 font-bold underline underline-offset-2 mx-0.5"
                    >
                      {token.ruby || token.kanji || token.text}
                    </span>
                  );
                }
                return <span key={idx}>{token.kanji || token.text}</span>;
              })}
            </div>
          </div>
        </div>

        {/* Video Scrubber & Playback Controls Bar */}
        <div className="px-4 py-2.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs text-slate-300 gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              className="hover:text-white transition-colors"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setProgressPercent(15);
                speakJapanese(activeClip.sentenceRomaji);
              }}
              className="hover:text-white transition-colors flex items-center gap-1 text-[11px]"
              title="Lặp lại 3s"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>3s</span>
            </button>

            <span className="font-mono text-[11px] text-slate-400">
              {activeClip.loopStart} / {activeClip.loopEnd}
            </span>
          </div>

          {/* Scrubber timeline */}
          <div className="relative flex-1 h-1.5 bg-slate-800 rounded-full cursor-pointer overflow-hidden">
            <div
              className="absolute left-0 top-0 bottom-0 bg-[#5B8267] rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
            {/* Loop range bracket markers */}
            <div
              className="absolute top-0 bottom-0 bg-emerald-400/30 border-x-2 border-emerald-400"
              style={{ left: "15%", width: "40%" }}
            />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
              Loop: <span className="text-emerald-400">ON</span>
            </span>

            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className="hover:text-white transition-colors"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              className="hover:text-white transition-colors"
              title="Toàn màn hình"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Context Sentence Card (Dynamic according to active clip) */}
      <div className="border border-slate-200/90 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 bg-white dark:bg-slate-900/80 text-center space-y-2 shadow-2xs">
        {/* Japanese Furigana Sentence */}
        <div className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 leading-relaxed flex items-center justify-center flex-wrap gap-x-1 gap-y-1.5">
          {activeClip.sentenceTokens.map((token, idx) => {
            if (token.isTargetWord) {
              return (
                <span
                  key={idx}
                  className="inline-flex items-center px-2 py-0.5 rounded-md border border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 font-bold mx-0.5"
                >
                  {token.ruby ? (
                    <ruby className="ruby-align">
                      {token.kanji}
                      <rt className="text-[10px] font-bold text-[#5B8267] dark:text-emerald-300">
                        {token.ruby}
                      </rt>
                    </ruby>
                  ) : (
                    token.text
                  )}
                </span>
              );
            }

            if (token.ruby) {
              return (
                <ruby key={idx} className="ruby-align">
                  {token.kanji}
                  <rt className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                    {token.ruby}
                  </rt>
                </ruby>
              );
            }

            return <span key={idx}>{token.text}</span>;
          })}
        </div>

        {/* Romaji */}
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono leading-relaxed">
          {renderHighlightedText(activeClip.sentenceRomaji, romajiCandidates)}
        </p>

        {/* Translation */}
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium italic leading-relaxed">
          <span className="font-bold text-slate-400 mr-1.5 not-italic">文</span>
          &ldquo;{renderHighlightedText(activeClip.sentenceVi, viCandidates, "not-italic")}&rdquo;
        </p>

        {/* Action Buttons */}
        <div className="pt-2 flex items-center justify-center flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => speakJapanese(activeClip.sentenceRomaji)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Phát âm mẫu câu này</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSaved(!isSaved)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              isSaved
                ? "bg-[#5B8267] text-white"
                : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${
                isSaved ? "fill-white" : "text-slate-400"
              }`}
            />
            <span>{isSaved ? "Đã lưu sổ tay" : "Lưu vào sổ tay"}</span>
          </button>

          {activeClip.grammarPoint && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowGrammarTip(!showGrammarTip)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Ngữ pháp {activeClip.grammarPoint}</span>
              </button>

              {showGrammarTip && (
                <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-72 p-3 bg-slate-900 text-white text-xs rounded-xl shadow-xl border border-slate-700 z-20 space-y-1 text-left">
                  <p className="font-bold text-emerald-400">
                    Ngữ pháp: {activeClip.grammarPoint}
                  </p>
                  <p className="text-slate-300 text-[11px]">
                    Điểm ngữ pháp xuất hiện trong câu thoại này để bạn đối chiếu ngữ cảnh tự nhiên.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Multi-Video Collection Strip (Authentic Context Clips) */}
      <div className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 sm:p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Film className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                  Bộ sưu tập video ngữ cảnh
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400">
                  {clips.length} video
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block truncate">
                Xem nhiều nhân vật trong anime và phim tài liệu sử dụng từ "{card.word}"
              </p>
            </div>
          </div>

          {/* Stepper for clips */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-mono font-medium text-slate-500 dark:text-slate-400 mr-1">
              Clip {selectedClipIndex + 1}/{clips.length}
            </span>
            <button
              type="button"
              disabled={selectedClipIndex === 0}
              onClick={handlePrevClip}
              title="Clip ngữ cảnh trước"
              className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={selectedClipIndex === clips.length - 1}
              onClick={handleNextClip}
              title="Clip ngữ cảnh tiếp theo"
              className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Video Clips Cards List (Scrollable horizontally) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {clips.map((clip, idx) => {
            const isSelected = idx === selectedClipIndex;
            return (
              <button
                key={clip.id || idx}
                type="button"
                onClick={() => handleSelectClip(idx)}
                className={`relative group rounded-xl p-2 text-left transition-all duration-200 flex flex-col justify-between ${
                  isSelected
                    ? "border-2 border-[#5B8267] bg-white dark:bg-slate-900 shadow-sm ring-2 ring-[#5B8267]/20"
                    : "border border-slate-200 dark:border-slate-700/80 bg-white/70 dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800"
                }`}
              >
                {/* Thumbnail Preview */}
                <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-slate-950 mb-1.5 border border-slate-200/60 dark:border-slate-800">
                  <img
                    src={clip.videoThumbnail}
                    alt={clip.videoTitle}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors" />

                  {/* Timestamp badge */}
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-black/75 text-white backdrop-blur-xs">
                    {clip.timestamp}
                  </span>

                  {/* Active Playing Indicator */}
                  {isSelected && (
                    <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#5B8267] text-white text-[9px] font-bold flex items-center gap-1 shadow-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      <span>Đang chọn</span>
                    </div>
                  )}
                </div>

                {/* Clip Meta */}
                <div className="space-y-0.5 min-w-0 w-full">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Cảnh {idx + 1}
                    </span>
                    {clip.characterSpeaker && (
                      <span className="text-[9px] font-medium text-[#5B8267] dark:text-emerald-400 truncate max-w-[80px]">
                        {clip.characterSpeaker}
                      </span>
                    )}
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                    {clip.seriesTitle || clip.videoTitle.split("·")[0]?.trim()}
                  </h4>

                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate font-mono">
                    {clip.clipInterval}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>


      {/* 5. Session & SM-2 Bar */}
      <div className="pt-2 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        {/* Left: Deck Topic */}
        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs">
          <span className="text-slate-400 font-mono font-bold">#</span>
          <span>Phiên học:</span>
          <span className="font-bold text-slate-800 dark:text-slate-100">
            {card.deckName || "Mẫu câu N3 - Hội thoại Anime"}
          </span>
        </div>

        {/* Center: Stepper */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={onPrevious}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <span>{card.cardIndex}</span>
            <span className="text-slate-400">/</span>
            <span>{String(totalCards).padStart(2, "0")}</span>
            <span className="px-1.5 py-0.5 rounded bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 text-[10px] font-bold">
              ✓ {completedCount}
            </span>
          </div>

          <button
            type="button"
            disabled={currentIndex === totalCards - 1}
            onClick={onNext}
            className="p-1.5 rounded-lg bg-[#5B8267] text-white hover:bg-[#4d6f57] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right: SM-2 Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onRate("again")}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            Chưa nhớ (1)
          </button>

          <button
            type="button"
            onClick={() => onRate("good")}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-amber-200 dark:border-amber-900/60 text-amber-600 dark:text-amber-400 bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
          >
            Khá ổn (2)
          </button>

          <button
            type="button"
            onClick={() => onRate("easy")}
            className="px-4 py-2 rounded-xl text-xs font-bold border border-emerald-300 dark:border-emerald-800/80 bg-emerald-50 dark:bg-emerald-950/40 text-[#5B8267] dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
          >
            Đã thuộc (Space)
          </button>
        </div>
      </div>
    </div>
  );
};
