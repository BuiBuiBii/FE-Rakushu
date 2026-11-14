"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Film,
  Volume2,
  Play,
  Pause,
  RotateCcw,
  Check,
  Search,
  Sparkles,
  Clock,
  Video,
  Loader2,
  ChevronDown,
  ChevronUp,
  X,
  Layers,
  AlertCircle,
} from "lucide-react";
import { videoApi } from "@/api/video.api";
import { LearnerVideoItem } from "@/types/video-api";
import { TranscriptLineDetail } from "@/types/curator-transcript";
import { QuestionMediaMetadataDto } from "@/types/srs-api";
import {
  ALL_LESSON_VIDEO_IDS,
  LESSON_TITLE_VI_MAP,
  formatVideoLessonTitle,
  getVideoThumbnailUrl,
} from "@/services/video-thumbnail-service";
import {
  timeSpanToSeconds,
  formatTimeSpanDisplay,
} from "@/services/curator-transcript-service";
import { cn } from "@/lib/utils";

export interface SystemVideoSegmentSelection {
  mediaUrl: string;
  mediaMetadata: QuestionMediaMetadataDto & Record<string, unknown>;
  suggestedPrompt?: string;
  suggestedAnswer?: string;
  videoTitle?: string;
}

export interface SystemVideoSegmentPickerProps {
  mediaType: "VIDEO" | "AUDIO";
  initialMediaUrl?: string;
  initialMetadata?: QuestionMediaMetadataDto | Record<string, unknown> | null;
  targetWord?: string;
  onSelectSegment: (selection: SystemVideoSegmentSelection) => void;
  onClear?: () => void;
}

export function SystemVideoSegmentPicker({
  mediaType,
  initialMediaUrl,
  initialMetadata,
  targetWord,
  onSelectSegment,
  onClear,
}: SystemVideoSegmentPickerProps) {
  // --- Video list state ---
  const [videos, setVideos] = useState<LearnerVideoItem[]>([]);
  const [loadingVideos, setLoadingVideos] = useState<boolean>(true);
  const [selectedVideoId, setSelectedVideoId] = useState<string>("");
  const [selectedVideo, setSelectedVideo] = useState<LearnerVideoItem | null>(null);

  // --- Transcript & Segment state ---
  const [transcriptLines, setTranscriptLines] = useState<TranscriptLineDetail[]>([]);
  const [loadingTranscript, setLoadingTranscript] = useState<boolean>(false);
  const [transcriptError, setTranscriptError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // --- Active chosen segment ---
  const [chosenSegment, setChosenSegment] = useState<TranscriptLineDetail | null>(null);
  const [isPickerExpanded, setIsPickerExpanded] = useState<boolean>(true);

  // --- Mini Media Player Preview ---
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(false);
  const [previewProgress, setPreviewProgress] = useState<number>(0);
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Thumbnail cache for current video
  const [currentThumbUrl, setCurrentThumbUrl] = useState<string>("");

  // 1. Load System Videos
  useEffect(() => {
    let isMounted = true;
    setLoadingVideos(true);

    const loadVideos = async () => {
      try {
        // Try getting videos from curator/public endpoint
        const res = await videoApi.getAllVideos({ pageSize: 50 }).catch(() => null);
        const fetchedItems = res?.items && res.items.length > 0 ? res.items : null;

        if (fetchedItems && fetchedItems.length > 0) {
          if (!isMounted) return;
          setVideos(fetchedItems);
          return;
        }

        // Fallback: build 15 standard lesson items
        const fallbackItems: LearnerVideoItem[] = ALL_LESSON_VIDEO_IDS.map((id, idx) => {
          const lessonNumber = idx + 1;
          const jpKey = `第${lessonNumber}課`;
          const viInfo = LESSON_TITLE_VI_MAP[jpKey];
          return {
            id,
            title: `${jpKey} ${viInfo?.viTitle || "Bài học"}`,
            description: viInfo?.viTitle || "",
            status: "Ready",
            duration: "00:03:00",
            viewCount: 0,
            saveCount: 0,
            learningUnitCount: 0,
            storageKey: `media-assets/videos/${jpKey}.mp4`,
          } as unknown as LearnerVideoItem;
        });

        if (isMounted) {
          setVideos(fallbackItems);
        }
      } catch (err) {
        console.warn("Lỗi khi tải danh sách video hệ thống:", err);
      } finally {
        if (isMounted) setLoadingVideos(false);
      }
    };

    loadVideos();

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Initial selection restoration
  useEffect(() => {
    if (!initialMetadata && !initialMediaUrl) return;

    const initialSegId =
      initialMetadata?.segmentId ||
      (initialMetadata as any)?.segment_id;

    if (initialSegId && !chosenSegment) {
      // Find matching video if possible or extract from metadata
      const initialVidId =
        (initialMetadata as any)?.videoId ||
        (initialMetadata as any)?.video_id;

      if (initialVidId && initialVidId !== selectedVideoId) {
        setSelectedVideoId(initialVidId);
      }

      // Reconstruct segment from metadata for immediate display
      const startTimeSec =
        initialMetadata?.startTime ?? (initialMetadata as any)?.start_time ?? 0;
      const endTimeSec =
        initialMetadata?.endTime ?? (initialMetadata as any)?.end_time ?? 5;

      const dummySeg: TranscriptLineDetail = {
        id: initialSegId,
        sequence: 1,
        startTime: String(startTimeSec),
        endTime: String(endTimeSec),
        text:
          initialMetadata?.fullSentence ||
          (initialMetadata as any)?.full_sentence ||
          initialMetadata?.clozeSentence ||
          (initialMetadata as any)?.cloze_sentence ||
          "",
        transcriptSpeaker: {
          speakerLabel: "spk_0",
          id: null,
          name: null,
          japaneseName: null,
          themeColor: null,
          avatarKey: null,
          description: null,
        },
        subtitle:
          (initialMetadata?.vietnameseSub || (initialMetadata as any)?.vietnamese_sub)
            ? {
                id: "sub-init",
                sequence: 1,
                languageCode: "VN",
                text:
                  initialMetadata?.vietnameseSub ||
                  (initialMetadata as any)?.vietnamese_sub ||
                  "",
              }
            : null,
        learningUnits: [],
        transcriptItems: [],
        bunsetsus: [],
      };
      setChosenSegment(dummySeg);
      setIsPickerExpanded(false);
    }
  }, [initialMetadata, initialMediaUrl]);

  // 3. When selectedVideoId changes, load video details & transcript
  useEffect(() => {
    if (!selectedVideoId) {
      setSelectedVideo(null);
      setTranscriptLines([]);
      setCurrentThumbUrl("");
      return;
    }

    let isMounted = true;
    setLoadingTranscript(true);
    setTranscriptError(null);

    // Fetch video details (to get mediaAssets with presigned S3 URLs)
    videoApi
      .getVideoById(selectedVideoId)
      .then((detail) => {
        if (!isMounted) return;
        setSelectedVideo(detail);
      })
      .catch(() => {
        // Fallback to item from list
        const found = videos.find((v) => v.id === selectedVideoId);
        if (isMounted && found) setSelectedVideo(found);
      });

    // Fetch thumbnail
    getVideoThumbnailUrl(selectedVideoId).then((url) => {
      if (isMounted) setCurrentThumbUrl(url);
    });

    // Fetch transcript details
    videoApi
      .getVideoTranscriptDetail(selectedVideoId)
      .then((res) => {
        if (!isMounted) return;
        const items = res?.items || [];
        setTranscriptLines(items);
        if (items.length === 0) {
          setTranscriptError("Video này chưa có dữ liệu phụ đề/transcript chi tiết.");
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error("Lỗi tải transcript video:", err);
        setTranscriptError("Không thể tải lời thoại cho video này. Vui lòng thử lại.");
      })
      .finally(() => {
        if (isMounted) setLoadingTranscript(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedVideoId, videos]);

  // 4. Resolve playable streaming URL for video/audio
  const playableStreamUrl = useMemo(() => {
    if (!selectedVideo) return "";
    const videoAsset = selectedVideo.mediaAssets?.find(
      (a) =>
        a.mediaType?.toLowerCase() === "video" ||
        a.contentType?.toLowerCase().startsWith("video/")
    );
    if (videoAsset?.storageKey) {
      if (videoAsset.storageKey.startsWith("http")) return videoAsset.storageKey;
      return `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080"}/${videoAsset.storageKey.replace(/^\/+/, "")}`;
    }
    const rawStorage = (selectedVideo as any)?.storageKey;
    if (rawStorage) {
      if (rawStorage.startsWith("http")) return rawStorage;
      return `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080"}/${rawStorage.replace(/^\/+/, "")}`;
    }
    return "";
  }, [selectedVideo]);

  // 5. Intelligent match: Sort & Filter transcript lines
  const filteredAndRankedLines = useMemo(() => {
    if (!transcriptLines.length) return [];

    const normQuery = searchQuery.trim().toLowerCase();
    const normTarget = targetWord?.trim().toLowerCase() || "";

    return transcriptLines
      .map((line) => {
        const textLower = (line.text || "").toLowerCase();
        const subLower = (line.subtitle?.text || "").toLowerCase();

        // Check if contains search query
        const matchesSearch =
          !normQuery ||
          textLower.includes(normQuery) ||
          subLower.includes(normQuery);

        // Check if contains target word
        const matchesTarget =
          Boolean(normTarget) &&
          (textLower.includes(normTarget) ||
            line.learningUnits?.some((lu) =>
              (lu.expression || lu.tokenSurface || "").toLowerCase().includes(normTarget)
            ));

        return {
          line,
          matchesSearch,
          matchesTarget,
        };
      })
      .filter((item) => item.matchesSearch)
      .sort((a, b) => {
        // Prioritize lines matching target word to the top
        if (a.matchesTarget && !b.matchesTarget) return -1;
        if (!a.matchesTarget && b.matchesTarget) return 1;
        return a.line.sequence - b.line.sequence;
      });
  }, [transcriptLines, searchQuery, targetWord]);

  // Count target matches
  const targetMatchCount = useMemo(() => {
    if (!targetWord?.trim() || !transcriptLines.length) return 0;
    const normTarget = targetWord.trim().toLowerCase();
    return transcriptLines.filter((l) =>
      (l.text || "").toLowerCase().includes(normTarget) ||
      l.learningUnits?.some((lu) =>
        (lu.expression || lu.tokenSurface || "").toLowerCase().includes(normTarget)
      )
    ).length;
  }, [transcriptLines, targetWord]);

  // 6. Handle Choosing a Segment
  const handleSelectSegment = (segment: TranscriptLineDetail) => {
    setChosenSegment(segment);
    setIsPickerExpanded(false);

    // Stop any preview
    stopPreview();

    // Calculate times
    const startSec = typeof segment.startTime === "string" && segment.startTime.includes(":")
      ? timeSpanToSeconds(segment.startTime)
      : parseFloat(segment.startTime as any) || 0;

    const endSec = typeof segment.endTime === "string" && segment.endTime.includes(":")
      ? timeSpanToSeconds(segment.endTime)
      : parseFloat(segment.endTime as any) || (startSec + 5);

    // Format display title
    const formattedTitle = selectedVideo
      ? formatVideoLessonTitle(selectedVideo.title).displayTitle
      : "Video bài học";

    // Auto-generate cloze sentence
    let clozeSentence = segment.text || "";
    if (targetWord && clozeSentence.includes(targetWord)) {
      clozeSentence = clozeSentence.replace(targetWord, "( ? )");
    }

    // Auto-generate suggested prompt
    let suggestedPrompt = "";
    if (mediaType === "VIDEO") {
      suggestedPrompt = `Xem đoạn video và chọn từ thích hợp điền vào phụ đề đục lỗ: 「${clozeSentence}」`;
    } else {
      suggestedPrompt = "Lắng nghe đoạn âm thanh thoại và gõ lại chính xác từ vựng bạn nghe được.";
    }

    // Clean storage key for DB storage
    const videoAsset = selectedVideo?.mediaAssets?.find(
      (a) =>
        a.mediaType?.toLowerCase() === "video" ||
        a.contentType?.toLowerCase().startsWith("video/")
    );
    const dbMediaUrl =
      (selectedVideo as any)?.storageKey ||
      videoAsset?.storageKey ||
      `media-assets/videos/${selectedVideo?.title || "lesson"}.mp4`;

    const metadata: QuestionMediaMetadataDto & Record<string, unknown> = {
      segmentId: segment.id,
      segment_id: segment.id,
      startTime: Math.round(startSec * 100) / 100,
      start_time: Math.round(startSec * 100) / 100,
      endTime: Math.round(endSec * 100) / 100,
      end_time: Math.round(endSec * 100) / 100,
      fullSentence: segment.text,
      full_sentence: segment.text,
      clozeSentence: clozeSentence,
      cloze_sentence: clozeSentence,
      vietnameseSub: segment.subtitle?.text || "",
      vietnamese_sub: segment.subtitle?.text || "",
      targetWord: targetWord || "",
      videoId: selectedVideo?.id || selectedVideoId,
      videoTitle: formattedTitle,
    };

    onSelectSegment({
      mediaUrl: dbMediaUrl,
      mediaMetadata: metadata,
      suggestedPrompt,
      suggestedAnswer: targetWord || undefined,
      videoTitle: formattedTitle,
    });
  };

  // 7. Mini Preview Player Logic
  const handleTogglePreview = () => {
    if (!chosenSegment) return;

    const player = mediaType === "VIDEO" ? videoPlayerRef.current : audioPlayerRef.current;
    if (!player) return;

    if (isPlayingPreview) {
      player.pause();
      setIsPlayingPreview(false);
      return;
    }

    const startSec = typeof chosenSegment.startTime === "string" && chosenSegment.startTime.includes(":")
      ? timeSpanToSeconds(chosenSegment.startTime)
      : parseFloat(chosenSegment.startTime as any) || 0;

    const endSec = typeof chosenSegment.endTime === "string" && chosenSegment.endTime.includes(":")
      ? timeSpanToSeconds(chosenSegment.endTime)
      : parseFloat(chosenSegment.endTime as any) || (startSec + 5);

    player.currentTime = startSec;
    player.play().then(() => {
      setIsPlayingPreview(true);
    }).catch((err) => {
      console.warn("Không thể phát preview media:", err);
    });

    // Set timeupdate watcher to stop at endSec
    const onTimeUpdate = () => {
      if (player.currentTime >= endSec) {
        player.pause();
        setIsPlayingPreview(false);
        player.removeEventListener("timeupdate", onTimeUpdate);
      } else {
        const totalDuration = endSec - startSec;
        const currentOffset = Math.max(0, player.currentTime - startSec);
        setPreviewProgress(totalDuration > 0 ? (currentOffset / totalDuration) * 100 : 0);
      }
    };

    player.addEventListener("timeupdate", onTimeUpdate);
  };

  const stopPreview = () => {
    if (videoPlayerRef.current) {
      videoPlayerRef.current.pause();
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    setIsPlayingPreview(false);
    setPreviewProgress(0);
  };

  // 8. Handle Clear Selection
  const handleClearChosenSegment = () => {
    stopPreview();
    setChosenSegment(null);
    setIsPickerExpanded(true);
    if (onClear) onClear();
  };

  return (
    <div className="w-full space-y-3 p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#18232e]/60 border border-slate-200/90 dark:border-slate-700/80">
      {/* ── HEADER & COLLAPSE TOGGLE ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {mediaType === "VIDEO" ? (
            <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              <Film className="w-4 h-4" />
            </div>
          ) : (
            <div className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Volume2 className="w-4 h-4" />
            </div>
          )}
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {mediaType === "VIDEO"
                ? "Chọn đoạn Video bài học trong hệ thống"
                : "Chọn đoạn Audio hội thoại trong hệ thống"}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Trích xuất trực tiếp phân đoạn lời thoại và mốc thời gian chuẩn từ 15 bài học Rakushu
            </p>
          </div>
        </div>

        {chosenSegment && (
          <button
            type="button"
            onClick={() => setIsPickerExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#5B8267] bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <span>{isPickerExpanded ? "Thu gọn bộ chọn" : "Đổi phân đoạn khác"}</span>
            {isPickerExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* ── CHOSEN SEGMENT PREVIEW CARD (When selected) ── */}
      {chosenSegment && (
        <div className="p-3 rounded-xl bg-white dark:bg-[#151f28] border-2 border-[#5B8267]/40 dark:border-[#5B8267]/50 shadow-xs space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-0">
              {/* Video Title & Time Badge */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5B8267]/15 text-[#5B8267] text-[11px] font-bold">
                  <Check className="w-3 h-3" />
                  Đã chọn phân đoạn #{chosenSegment.sequence}
                </span>

                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-mono font-medium">
                  <Clock className="w-3 h-3 text-[#5B8267]" />
                  {formatTimeSpanDisplay(chosenSegment.startTime)} -{" "}
                  {formatTimeSpanDisplay(chosenSegment.endTime)}
                </span>

                {selectedVideo && (
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate max-w-xs">
                    {formatVideoLessonTitle(selectedVideo.title).displayTitle}
                  </span>
                )}
              </div>

              {/* Japanese Text */}
              <p className="text-sm font-japanese font-medium text-slate-900 dark:text-slate-100 leading-relaxed pt-1">
                {chosenSegment.text}
              </p>

              {/* Vietnamese Subtitle */}
              {chosenSegment.subtitle?.text && (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                  &ldquo;{chosenSegment.subtitle.text}&rdquo;
                </p>
              )}
            </div>

            {/* Clear button */}
            <button
              type="button"
              onClick={handleClearChosenSegment}
              className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              title="Hủy chọn phân đoạn này"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Mini Preview Player Controls */}
          {playableStreamUrl && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePreview}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#5B8267] hover:bg-[#486751] text-white transition-colors cursor-pointer shadow-xs"
              >
                {isPlayingPreview ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Tạm dừng</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Nghe thử đoạn này</span>
                  </>
                )}
              </button>

              {/* Progress bar */}
              <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#5B8267] transition-all duration-150"
                  style={{ width: `${previewProgress}%` }}
                />
              </div>

              <span className="text-[10px] font-mono text-slate-400">
                {isPlayingPreview ? "Đang phát..." : "Click để phát"}
              </span>

              {/* Hidden media player element */}
              {mediaType === "VIDEO" ? (
                <video
                  ref={videoPlayerRef}
                  src={playableStreamUrl}
                  preload="metadata"
                  className="hidden"
                />
              ) : (
                <audio
                  ref={audioPlayerRef}
                  src={playableStreamUrl}
                  preload="metadata"
                  className="hidden"
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* ── EXPANDABLE SELECTION INTERFACE ── */}
      {isPickerExpanded && (
        <div className="space-y-3 pt-2">
          {/* STEP 1: Select Lesson Video */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Video className="w-3.5 h-3.5 text-[#5B8267]" />
                1. Chọn Bài học (Video ngữ cảnh):
              </span>
              {loadingVideos && (
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Đang tải danh sách bài học...
                </span>
              )}
            </label>

            <select
              value={selectedVideoId}
              onChange={(e) => setSelectedVideoId(e.target.value)}
              disabled={loadingVideos}
              className="w-full px-3 py-2 text-xs font-medium bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] cursor-pointer disabled:opacity-60"
            >
              <option value="">-- Vui lòng chọn bài học từ danh sách 15 video hệ thống --</option>
              {videos.map((vid) => {
                const titleInfo = formatVideoLessonTitle(vid.title);
                return (
                  <option key={vid.id} value={vid.id}>
                    {titleInfo.displayTitle} {vid.duration ? `(${vid.duration})` : ""}
                  </option>
                );
              })}
            </select>
          </div>

          {/* STEP 2: Transcript Segment Browser */}
          {selectedVideoId && (
            <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                  2. Chọn Phân đoạn lời thoại (Transcript Segment):
                </label>

                {/* Search input inside transcript */}
                <div className="relative max-w-xs w-full">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Lọc lời thoại hoặc tiếng Việt..."
                    className="w-full pl-8 pr-2.5 py-1 text-xs bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#5B8267]"
                  />
                </div>
              </div>

              {/* Target Word Match Notification Banner */}
              {targetWord && targetMatchCount > 0 && (
                <div className="p-2 rounded-xl bg-[#5B8267]/10 border border-[#5B8267]/30 flex items-center gap-2 text-xs text-[#5B8267] dark:text-[#7ba989]">
                  <Sparkles className="w-4 h-4 shrink-0 text-[#5B8267]" />
                  <span>
                    Phát hiện <strong>{targetMatchCount}</strong> phân đoạn chứa từ vựng mục tiêu 「
                    <strong>{targetWord}</strong>」. Đã tự động ưu tiên lên đầu danh sách!
                  </span>
                </div>
              )}

              {/* Loading State */}
              {loadingTranscript && (
                <div className="p-8 text-center bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#5B8267] mx-auto" />
                  <p className="text-xs text-slate-500">Đang tải toàn bộ phụ đề và mốc thời gian...</p>
                </div>
              )}

              {/* Error State */}
              {!loadingTranscript && transcriptError && (
                <div className="p-4 text-center bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl space-y-1">
                  <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 mx-auto" />
                  <p className="text-xs text-amber-700 dark:text-amber-300">{transcriptError}</p>
                </div>
              )}

              {/* Transcript Segment List */}
              {!loadingTranscript && !transcriptError && (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-2">
                  {filteredAndRankedLines.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      Không tìm thấy phân đoạn nào khớp với bộ lọc tìm kiếm.
                    </div>
                  ) : (
                    filteredAndRankedLines.map(({ line, matchesTarget }) => {
                      const isChosen = chosenSegment?.id === line.id;
                      return (
                        <div
                          key={line.id}
                          onClick={() => handleSelectSegment(line)}
                          className={cn(
                            "p-2.5 rounded-xl border transition-all cursor-pointer text-left space-y-1",
                            isChosen
                              ? "bg-[#5B8267]/10 border-[#5B8267] shadow-xs"
                              : matchesTarget
                              ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 hover:border-[#5B8267]"
                              : "bg-slate-50/50 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 hover:border-slate-300"
                          )}
                        >
                          {/* Segment Meta */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                                #{line.sequence}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-[#5B8267]" />
                                {formatTimeSpanDisplay(line.startTime)} -{" "}
                                {formatTimeSpanDisplay(line.endTime)}
                              </span>
                            </div>

                            {matchesTarget && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989]">
                                <Sparkles className="w-3 h-3" />
                                Chứa từ vựng 「{targetWord}」
                              </span>
                            )}
                          </div>

                          {/* Japanese Text */}
                          <p className="text-xs sm:text-sm font-japanese font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                            {targetWord && line.text.includes(targetWord) ? (
                              <>
                                {line.text.split(targetWord).map((part, idx, arr) => (
                                  <React.Fragment key={idx}>
                                    {part}
                                    {idx < arr.length - 1 && (
                                      <mark className="bg-[#5B8267]/20 text-[#5B8267] dark:text-emerald-400 font-bold px-0.5 rounded">
                                        {targetWord}
                                      </mark>
                                    )}
                                  </React.Fragment>
                                ))}
                              </>
                            ) : (
                              line.text
                            )}
                          </p>

                          {/* Subtitle */}
                          {line.subtitle?.text && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                              {line.subtitle.text}
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
