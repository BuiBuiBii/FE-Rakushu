"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  RotateCcw,
  Languages,
  Film,
  Sparkles,
  Clock,
  HardDrive,
  FolderKanban,
  Tag,
  ShieldCheck,
  CheckCircle,
  ExternalLink,
  Loader2,
  AlertCircle,
  User,
} from "lucide-react";
import { LearnerVideoItem } from "@/types/video-api";
import { videoApi } from "@/api/video.api";
import { extractYouTubeVideoId } from "@/lib/youtube";
import {
  formatSecondsToTime,
  parseDurationToSeconds,
  formatBytes,
  normalizeSourceType,
  getSourceTypeLabel,
} from "@/services/admin-materials.service";
import { TranscriptDetailResponse, TranscriptSegmentDetailDto } from "@/types/curator-transcript";
import { cn } from "@/lib/utils";

interface VideoPreviewModalProps {
  video: LearnerVideoItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function VideoPreviewModal({
  video,
  isOpen,
  onClose,
}: VideoPreviewModalProps) {
  const [mounted, setMounted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<TranscriptDetailResponse | null>(null);
  const [isLoadingTranscript, setIsLoadingTranscript] = useState<boolean>(false);
  const [transcriptError, setTranscriptError] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [showFurigana, setShowFurigana] = useState<boolean>(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const transcriptContainerRef = useRef<HTMLDivElement | null>(null);
  const activeSegmentRef = useRef<HTMLDivElement | null>(null);

  // Identify YouTube video
  const youtubeId = useMemo(() => {
    if (!video) return null;
    return (
      extractYouTubeVideoId(video.sourceUrl) ||
      extractYouTubeVideoId((video as any).youtubeUrl) ||
      extractYouTubeVideoId(video.slug)
    );
  }, [video]);

  // Load Transcript details when modal opens
  useEffect(() => {
    if (!isOpen || !video) {
      setTranscript(null);
      setCurrentTime(0);
      setIsPlaying(false);
      return;
    }

    let isMounted = true;
    const fetchTranscript = async () => {
      setIsLoadingTranscript(true);
      setTranscriptError(null);
      try {
        const data = await videoApi.getVideoTranscriptDetail(video.id, {
          pageNumber: 1,
          pageSize: 100,
        });
        if (isMounted) {
          setTranscript(data);
        }
      } catch (err: any) {
        if (isMounted) {
          // If transcript detail has no items yet, fallback gracefully
          try {
            const fallback = await videoApi.getTranscriptLearning(video.id, {
              pageNumber: 1,
              pageSize: 100,
            });
            if (fallback && Array.isArray((fallback as any).items)) {
              setTranscript({
                items: (fallback as any).items,
                segments: (fallback as any).items,
              } as any);
            } else {
              setTranscript(null);
            }
          } catch {
            setTranscriptError("Chưa có phụ đề bóc tách hoặc pipeline AI đang xử lý.");
          }
        }
      } finally {
        if (isMounted) {
          setIsLoadingTranscript(false);
        }
      }
    };

    fetchTranscript();

    return () => {
      isMounted = false;
    };
  }, [isOpen, video]);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Lock scroll container (<main>, body, html) to completely freeze background while modal is open
  useEffect(() => {
    if (!isOpen) return;

    // 1. Lock the actual Admin scroll container (<main> in admin/layout.tsx)
    const mainEl = document.querySelector("main");
    const originalMainOverflow = mainEl ? mainEl.style.overflow : "";
    if (mainEl) {
      mainEl.style.overflow = "hidden";
    }

    // 2. Lock body and html
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    // 3. Block wheel and touchmove events when hovering outside the modal card
    const handleWheelOutside = (e: WheelEvent) => {
      const modalBox = document.getElementById("video-preview-modal-content");
      if (modalBox && !modalBox.contains(e.target as Node)) {
        e.preventDefault();
      }
    };

    const handleTouchOutside = (e: TouchEvent) => {
      const modalBox = document.getElementById("video-preview-modal-content");
      if (modalBox && !modalBox.contains(e.target as Node)) {
        e.preventDefault();
      }
    };

    window.addEventListener("wheel", handleWheelOutside, { passive: false });
    window.addEventListener("touchmove", handleTouchOutside, { passive: false });

    return () => {
      if (mainEl) mainEl.style.overflow = originalMainOverflow;
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
      window.removeEventListener("wheel", handleWheelOutside);
      window.removeEventListener("touchmove", handleTouchOutside);
    };
  }, [isOpen]);

  // Active segment index based on current playback time
  const segments = useMemo(() => {
    if (!transcript) return [];
    if (Array.isArray((transcript as any).segments)) {
      return (transcript as any).segments as TranscriptSegmentDetailDto[];
    }
    if (Array.isArray((transcript as any).items)) {
      return (transcript as any).items as TranscriptSegmentDetailDto[];
    }
    return [];
  }, [transcript]);

  // Helper to parse segment start/end time in seconds
  const parseTimeSpan = (timeStr?: string | null): number => {
    if (!timeStr) return 0;
    // format "00:00:01.1490000" or "01:14"
    const parts = timeStr.split(":");
    if (parts.length === 3) {
      return (
        parseFloat(parts[0]) * 3600 +
        parseFloat(parts[1]) * 60 +
        parseFloat(parts[2])
      );
    }
    if (parts.length === 2) {
      return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
    }
    const num = parseFloat(timeStr);
    return isNaN(num) ? 0 : num;
  };

  const activeSegmentIndex = useMemo(() => {
    if (!segments || segments.length === 0) return -1;
    return segments.findIndex((seg) => {
      const start = parseTimeSpan(seg.startTime);
      const end = parseTimeSpan(seg.endTime);
      return currentTime >= start && (end > start ? currentTime <= end : currentTime <= start + 4);
    });
  }, [segments, currentTime]);

  // Auto-scroll to active segment
  useEffect(() => {
    if (autoScroll && activeSegmentRef.current && transcriptContainerRef.current) {
      activeSegmentRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [activeSegmentIndex, autoScroll]);

  // HTML5 Video Playback handlers
  const handleSeek = (seconds: number) => {
    setCurrentTime(seconds);
    if (videoElementRef.current) {
      videoElementRef.current.currentTime = seconds;
      if (!isPlaying) {
        videoElementRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    }
  };

  const togglePlay = () => {
    if (!videoElementRef.current) return;
    if (isPlaying) {
      videoElementRef.current.pause();
      setIsPlaying(false);
    } else {
      videoElementRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  if (!isOpen || !video || !mounted) return null;

  const sourceConfig = getSourceTypeLabel(normalizeSourceType(video.sourceType));
  const videoDurationSec = parseDurationToSeconds(video.duration);

  // Direct video URL if uploaded file
  const videoDirectUrl =
    video.sourceUrl ||
    (video.mediaAssets && video.mediaAssets.find((a: any) => a.storageKey)?.storageKey) ||
    "";

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="video-preview-modal-content"
        className="relative w-full max-w-5xl bg-white dark:bg-[#0f1722] border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 pr-4">
            <span
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border shrink-0",
                sourceConfig.badgeClass
              )}
            >
              <Film className="w-3.5 h-3.5" />
              <span>{sourceConfig.label}</span>
            </span>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate font-sans">
              {video.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Đóng cửa sổ xem thử (ESC)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Content Area: Split 60% Video Player, 40% Interactive Transcript */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left / Top: Video Player Canvas */}
          <div className="w-full lg:w-7/12 bg-black flex flex-col justify-between shrink-0 relative overflow-hidden select-none">
            {youtubeId ? (
              // Embedded YouTube Player
              <div className="w-full h-full min-h-[300px] sm:min-h-[380px] lg:min-h-full relative bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1`}
                  title={video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full absolute inset-0 border-0"
                />
              </div>
            ) : videoDirectUrl && !videoDirectUrl.startsWith("http://localhost") ? (
              // HTML5 Direct Video Player
              <div className="relative w-full h-full min-h-[280px] sm:min-h-[360px] flex items-center justify-center bg-black">
                <video
                  ref={videoElementRef}
                  src={videoDirectUrl}
                  poster={video.thumbnail}
                  controls
                  playsInline
                  onTimeUpdate={(e) => {
                    const ct = (e.target as HTMLVideoElement).currentTime;
                    setCurrentTime(ct);
                  }}
                  onLoadedMetadata={(e) => {
                    setDuration((e.target as HTMLVideoElement).duration);
                  }}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  className="w-full h-full max-h-[500px] object-contain"
                />
              </div>
            ) : (
              // Fallback Player with Video Poster & Simulated Scrubbing
              <div className="relative w-full h-full min-h-[280px] sm:min-h-[360px] flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
                {video.thumbnail ? (
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-30 filter blur-xs"
                  />
                ) : null}

                <div className="relative z-10 flex flex-col items-center max-w-sm">
                  <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white mb-3 shadow-lg">
                    <Film className="w-7 h-7 text-[#5B8267]" />
                  </div>
                  <h4 className="text-white font-bold text-sm mb-1">{video.title}</h4>
                  <p className="text-xs text-slate-300 mb-4">
                    Tệp video gốc đã được lưu trữ an toàn trên máy chủ đám mây. Admin có thể xem thử danh sách phụ đề bóc tách bên phải.
                  </p>
                  {video.sourceUrl && (
                    <a
                      href={video.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-md transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Mở liên kết nguồn ngoài</span>
                    </a>
                  )}
                </div>

                {/* Simulated playback controls for testing transcript sync */}
                <div className="absolute bottom-3 left-3 right-3 z-10 p-2.5 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-8 h-8 rounded-lg bg-[#5B8267] hover:bg-[#4d6f57] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>

                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={videoDurationSec || 100}
                      value={currentTime}
                      onChange={(e) => handleSeek(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#5B8267]"
                    />
                    <span className="text-[11px] font-mono text-white/80 shrink-0">
                      {formatSecondsToTime(currentTime)} / {formatSecondsToTime(videoDurationSec)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right / Bottom: Interactive Subtitle Transcript Pane */}
          <div className="w-full lg:w-5/12 flex flex-col bg-slate-50/50 dark:bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800">
            {/* Transcript Toolbar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 shrink-0">
              <div className="flex items-center gap-2">
                <Languages className="w-4 h-4 text-[#5B8267]" />
                <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Phụ đề bóc tách tương tác
                </span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                  {segments.length} câu
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Toggle Furigana */}
                <button
                  type="button"
                  onClick={() => setShowFurigana(!showFurigana)}
                  className={cn(
                    "px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer",
                    showFurigana
                      ? "bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] border-emerald-200 dark:border-emerald-800"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
                  )}
                  title="Bật/Tắt phiên âm Furigana trên đầu Kanji"
                >
                  Furigana (ルビ)
                </button>

                {/* Auto-scroll button */}
                <button
                  type="button"
                  onClick={() => setAutoScroll(!autoScroll)}
                  className={cn(
                    "px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer",
                    autoScroll
                      ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border-[#5B8267]/30 dark:border-[#7da78c]/45"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
                  )}
                  title="Tự động cuộn theo tiến trình video"
                >
                  Cuộn tự động
                </button>
              </div>
            </div>

            {/* Transcript List Scroll Container */}
            <div
              ref={transcriptContainerRef}
              className="flex-1 overflow-y-auto p-3.5 space-y-2.5 [scrollbar-width:thin]"
            >
              {isLoadingTranscript ? (
                <div className="py-12 flex flex-col items-center justify-center text-slate-400 space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
                  <span className="text-xs">Đang tải dữ liệu phụ đề bóc tách...</span>
                </div>
              ) : transcriptError ? (
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-200 text-xs text-center my-6">
                  <AlertCircle className="w-5 h-5 mx-auto mb-1.5 text-amber-600 dark:text-amber-400" />
                  <p className="font-semibold">{transcriptError}</p>
                  <p className="text-[11px] text-amber-600 dark:text-amber-300 mt-1">
                    Hệ thống sẽ tự động cập nhật ngay khi pipeline AI hoàn tất các chặng Whisper & NLP.
                  </p>
                </div>
              ) : segments.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <Languages className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Video chưa có phụ đề bóc tách
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Hãy kiểm tra nhật ký bóc tách tại Khối 4 để theo dõi tiến độ Job.
                  </p>
                </div>
              ) : (
                segments.map((seg, idx) => {
                  const isActive = idx === activeSegmentIndex;
                  const startSec = parseTimeSpan(seg.startTime);
                  const endSec = parseTimeSpan(seg.endTime);

                  // Extract Vietnamese translation
                  const viSubtitle =
                    seg.subtitle?.text ||
                    (seg as any).subtitleText ||
                    (seg as any).translation ||
                    "";

                  // Extract speaker info
                  const speakerInfo = seg.transcriptSpeaker || (seg as any).speaker;

                  // Extract tokens from bunsetsus or direct tokens
                  const allTokens =
                    seg.bunsetsus && seg.bunsetsus.length > 0
                      ? seg.bunsetsus.flatMap((b) => b.tokens || [])
                      : ((seg as any).tokens || []);

                  // Extract text
                  const rawJapanese =
                    seg.text ||
                    (allTokens.length > 0 ? allTokens.map((t: any) => t.surface).join("") : "");

                  return (
                    <div
                      key={seg.id || idx}
                      ref={isActive ? activeSegmentRef : null}
                      onClick={() => handleSeek(startSec)}
                      className={cn(
                        "p-3 rounded-2xl border transition-all duration-200 cursor-pointer text-xs",
                        isActive
                          ? "bg-emerald-50/90 dark:bg-emerald-950/50 border-[#5B8267] dark:border-emerald-600 shadow-xs ring-1 ring-[#5B8267]/30 scale-[1.01]"
                          : "bg-white dark:bg-slate-900/80 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                      )}
                    >
                      {/* Segment header: Timestamp + Speaker badge */}
                      <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px]">
                        <span className="font-mono font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#5B8267]" />
                          <span>
                            {formatSecondsToTime(startSec)} - {formatSecondsToTime(endSec)}
                          </span>
                        </span>

                        {speakerInfo && speakerInfo.speakerLabel && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {speakerInfo.name || speakerInfo.speakerLabel}
                          </span>
                        )}
                      </div>

                      {/* Japanese sentence with Furigana (line-height >= 2.0 standard from DESIGN.md) */}
                      <div className="text-sm font-japanese font-medium text-slate-900 dark:text-slate-100 leading-loose furigana-line mb-1">
                        {allTokens.length > 0 ? (
                          <div className="flex flex-wrap items-baseline gap-x-0.5">
                            {allTokens.map((tok: any, tIdx: number) => {
                              const hasFurigana =
                                showFurigana && tok.reading && tok.reading !== tok.surface;
                              if (hasFurigana) {
                                return (
                                  <ruby key={tok.id || tIdx} className="inline-flex flex-col items-center">
                                    <rt className="text-[0.6em] text-slate-400 dark:text-slate-500 select-none leading-none">
                                      {tok.reading}
                                    </rt>
                                    <span>{tok.surface}</span>
                                  </ruby>
                                );
                              }
                              return <span key={tok.id || tIdx}>{tok.surface}</span>;
                            })}
                          </div>
                        ) : (
                          <span>{rawJapanese}</span>
                        )}
                      </div>

                      {/* Vietnamese Subtitle Translation */}
                      {viSubtitle && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-sans italic border-t border-slate-100 dark:border-slate-800/60 pt-1 mt-1">
                          {viSubtitle}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Video Metadata Footer */}
            <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 shrink-0 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                {video.series && (
                  <span className="flex items-center gap-1">
                    <FolderKanban className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {video.series.name}
                    </span>
                  </span>
                )}
                {video.contentCategory && (
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                    <span>{video.contentCategory.name}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span>Thời lượng: {video.duration || formatSecondsToTime(videoDurationSec)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
