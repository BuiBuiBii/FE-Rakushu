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
  Headphones,
  EyeOff,
  VideoOff,
} from "lucide-react";
import { videoApi } from "@/api/video.api";
import { knowledgeMeaningApi } from "@/api/knowledge-meaning.api";
import { LearnerVideoItem } from "@/types/video-api";
import { TranscriptLineDetail } from "@/types/curator-transcript";
import { MeaningMediaContextDto } from "@/types/knowledge-meaning";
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
  suggestedExplanation?: string;
  videoTitle?: string;
}

export interface SystemVideoSegmentPickerProps {
  mediaType: "VIDEO" | "AUDIO";
  meaningId?: string;
  initialMediaUrl?: string;
  initialMetadata?: QuestionMediaMetadataDto | Record<string, unknown> | null;
  targetWord?: string;
  onSelectSegment: (selection: SystemVideoSegmentSelection) => void;
  onClear?: () => void;
}

export function SystemVideoSegmentPicker({
  mediaType,
  meaningId,
  initialMediaUrl,
  initialMetadata,
  targetWord,
  onSelectSegment,
  onClear,
}: SystemVideoSegmentPickerProps) {
  // --- Media Contexts from Backend (GET /api/knowledge-meanings/{meaningId}/media-contexts) ---
  const [mediaContexts, setMediaContexts] = useState<MeaningMediaContextDto[]>([]);
  const [loadingContexts, setLoadingContexts] = useState<boolean>(false);
  const [contextsError, setContextsError] = useState<string | null>(null);
  const [selectedContext, setSelectedContext] = useState<MeaningMediaContextDto | null>(null);

  // --- Manual 15-Lesson Browser (Fallback) ---
  const [showManualBrowser, setShowManualBrowser] = useState<boolean>(false);
  const [videos, setVideos] = useState<LearnerVideoItem[]>([]);
  const [loadingVideos, setLoadingVideos] = useState<boolean>(false);
  const [selectedVideoId, setSelectedVideoId] = useState<string>("");
  const [selectedVideo, setSelectedVideo] = useState<LearnerVideoItem | null>(null);
  const [transcriptLines, setTranscriptLines] = useState<TranscriptLineDetail[]>([]);
  const [loadingTranscript, setLoadingTranscript] = useState<boolean>(false);
  const [transcriptError, setTranscriptError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // --- Active chosen segment representation ---
  const [chosenDisplay, setChosenDisplay] = useState<{
    id: string;
    videoTitle: string;
    startTime: number;
    endTime: number;
    fullSentence: string;
    clozeSentence: string;
    translatedSentence: string;
    playableUrl: string;
  } | null>(null);

  const [isPickerExpanded, setIsPickerExpanded] = useState<boolean>(true);

  // --- Mini Media Player Preview ---
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(false);
  const [isBufferingPreview, setIsBufferingPreview] = useState<boolean>(false);
  const [previewProgress, setPreviewProgress] = useState<number>(0);
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const previewResetTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (previewResetTimerRef.current) clearTimeout(previewResetTimerRef.current);
    };
  }, []);

  // 1. Tự động gọi API mới: GET /api/knowledge-meanings/{meaningId}/media-contexts khi có meaningId
  useEffect(() => {
    if (!meaningId) {
      setMediaContexts([]);
      return;
    }

    let isMounted = true;
    setLoadingContexts(true);
    setContextsError(null);

    knowledgeMeaningApi
      .getMeaningMediaContexts(meaningId, { maxCount: 20 })
      .then((items) => {
        if (!isMounted) return;
        const list = Array.isArray(items) ? items : [];
        setMediaContexts(list);
        if (list.length === 0) {
          // Nếu không có video chứa từ này, mở tùy chọn duyệt 15 bài học làm fallback
          setShowManualBrowser(true);
        } else {
          setShowManualBrowser(false);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn("Lỗi khi tải media-contexts từ API mới:", err);
        setContextsError("Không thể tải danh sách đoạn video ngữ cảnh.");
        setShowManualBrowser(true);
      })
      .finally(() => {
        if (isMounted) setLoadingContexts(false);
      });

    return () => {
      isMounted = false;
    };
  }, [meaningId]);

  // 2. Khôi phục trạng thái ban đầu khi sửa câu hỏi (Edit form restoration)
  useEffect(() => {
    if (!initialMetadata && !initialMediaUrl) return;

    const segId =
      initialMetadata?.segmentId ||
      (initialMetadata as any)?.segment_id;

    if (segId && !chosenDisplay) {
      const startTime =
        initialMetadata?.startTime ?? (initialMetadata as any)?.start_time ?? 0;
      const endTime =
        initialMetadata?.endTime ?? (initialMetadata as any)?.end_time ?? 5;
      const fullSentence =
        initialMetadata?.fullSentence ||
        (initialMetadata as any)?.full_sentence ||
        "";
      const clozeSentence =
        initialMetadata?.clozeSentence ||
        (initialMetadata as any)?.cloze_sentence ||
        fullSentence;
      const translatedSentence =
        initialMetadata?.vietnameseSub ||
        (initialMetadata as any)?.vietnamese_sub ||
        "";
      const videoTitle =
        (initialMetadata as any)?.videoTitle ||
        (initialMetadata as any)?.video_title ||
        "Video ngữ cảnh bài học";

      setChosenDisplay({
        id: segId,
        videoTitle,
        startTime,
        endTime,
        fullSentence,
        clozeSentence,
        translatedSentence,
        playableUrl: initialMediaUrl || "",
      });
      setIsPickerExpanded(false);
    }
  }, [initialMetadata, initialMediaUrl]);

  // 3. Tải danh sách 15 video khi Curator bật bộ duyệt thủ công
  useEffect(() => {
    if (!showManualBrowser || videos.length > 0) return;

    let isMounted = true;
    setLoadingVideos(true);

    videoApi
      .getAllVideos({ pageSize: 50 })
      .then((res) => {
        if (!isMounted) return;
        if (res?.items && res.items.length > 0) {
          setVideos(res.items);
          return;
        }
        throw new Error("No videos");
      })
      .catch(() => {
        // Fallback 15 standard lessons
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
        if (isMounted) setVideos(fallbackItems);
      })
      .finally(() => {
        if (isMounted) setLoadingVideos(false);
      });

    return () => {
      isMounted = false;
    };
  }, [showManualBrowser, videos.length]);

  // 4. Khi chọn 1 video cụ thể trong bộ duyệt thủ công
  useEffect(() => {
    if (!selectedVideoId) {
      setSelectedVideo(null);
      setTranscriptLines([]);
      return;
    }

    let isMounted = true;
    setLoadingTranscript(true);
    setTranscriptError(null);

    videoApi
      .getVideoById(selectedVideoId)
      .then((detail) => {
        if (!isMounted) return;
        setSelectedVideo(detail);
      })
      .catch(() => {
        const found = videos.find((v) => v.id === selectedVideoId);
        if (isMounted && found) setSelectedVideo(found);
      });

    videoApi
      .getVideoTranscriptDetail(selectedVideoId)
      .then((res) => {
        if (!isMounted) return;
        setTranscriptLines(res?.items || []);
        if (!res?.items?.length) {
          setTranscriptError("Video này chưa có phụ đề chi tiết.");
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setTranscriptError("Không thể tải phụ đề cho video này.");
      })
      .finally(() => {
        if (isMounted) setLoadingTranscript(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedVideoId, videos]);

  // 5. Chọn một ngữ cảnh từ API mới (GET /api/knowledge-meanings/{meaningId}/media-contexts)
  const handleSelectMediaContext = (ctx: MeaningMediaContextDto) => {
    setSelectedContext(ctx);
    stopPreview();

    const formattedTitle = formatVideoLessonTitle(ctx.videoTitle).displayTitle;

    setChosenDisplay({
      id: ctx.transcriptSegmentId,
      videoTitle: formattedTitle,
      startTime: ctx.startTime,
      endTime: ctx.endTime,
      fullSentence: ctx.originalSentence,
      clozeSentence: ctx.clozeSentence,
      translatedSentence: ctx.translatedSentence,
      playableUrl: ctx.videoUrl,
    });

    setIsPickerExpanded(false);

    // Gợi ý câu hỏi tự động
    let suggestedPrompt = "";
    if (mediaType === "VIDEO") {
      suggestedPrompt = `Xem đoạn video và chọn từ thích hợp điền vào phụ đề đục lỗ: 「${ctx.clozeSentence}」`;
    } else {
      suggestedPrompt = "Lắng nghe đoạn âm thanh thoại và gõ lại chính xác từ vựng bạn nghe được.";
    }

    const metadata: QuestionMediaMetadataDto & Record<string, unknown> = {
      startTime: Math.round(ctx.startTime * 100) / 100,
      start_time: Math.round(ctx.startTime * 100) / 100,
      endTime: Math.round(ctx.endTime * 100) / 100,
      end_time: Math.round(ctx.endTime * 100) / 100,
      segmentId: ctx.transcriptSegmentId,
      segment_id: ctx.transcriptSegmentId,
      fullSentence: ctx.originalSentence,
      full_sentence: ctx.originalSentence,
      clozeSentence: ctx.clozeSentence,
      cloze_sentence: ctx.clozeSentence,
      vietnameseSub: ctx.translatedSentence,
      vietnamese_sub: ctx.translatedSentence,
      videoId: ctx.videoId,
      videoTitle: formattedTitle,
      storageKey: ctx.storageKey,
      targetWord: targetWord || "",
    };

    onSelectSegment({
      mediaUrl: ctx.videoUrl, // Presigned S3 link từ API mới
      mediaMetadata: metadata,
      suggestedPrompt,
      suggestedAnswer: targetWord || undefined,
      suggestedExplanation: ctx.translatedSentence,
      videoTitle: formattedTitle,
    });
  };

  // 6. Chọn phân đoạn thủ công (Fallback từ 15 bài học)
  const handleSelectManualSegment = (segment: TranscriptLineDetail) => {
    stopPreview();

    const startSec =
      typeof segment.startTime === "string" && segment.startTime.includes(":")
        ? timeSpanToSeconds(segment.startTime)
        : parseFloat(segment.startTime as any) || 0;

    const endSec =
      typeof segment.endTime === "string" && segment.endTime.includes(":")
        ? timeSpanToSeconds(segment.endTime)
        : parseFloat(segment.endTime as any) || startSec + 5;

    const formattedTitle = selectedVideo
      ? formatVideoLessonTitle(selectedVideo.title).displayTitle
      : "Video bài học";

    let clozeSentence = segment.text || "";
    if (targetWord && clozeSentence.includes(targetWord)) {
      clozeSentence = clozeSentence.replace(targetWord, "( ? )");
    }

    // Resolve stream URL
    const videoAsset = selectedVideo?.mediaAssets?.find(
      (a) =>
        a.mediaType?.toLowerCase() === "video" ||
        a.contentType?.toLowerCase().startsWith("video/")
    );
    const playableUrl =
      videoAsset?.storageKey || (selectedVideo as any)?.storageKey || "";
    const fullPlayableUrl = playableUrl.startsWith("http")
      ? playableUrl
      : `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080"}/${playableUrl.replace(/^\/+/, "")}`;

    setChosenDisplay({
      id: segment.id,
      videoTitle: formattedTitle,
      startTime: startSec,
      endTime: endSec,
      fullSentence: segment.text,
      clozeSentence,
      translatedSentence: segment.subtitle?.text || "",
      playableUrl: fullPlayableUrl,
    });

    setIsPickerExpanded(false);

    let suggestedPrompt = "";
    if (mediaType === "VIDEO") {
      suggestedPrompt = `Xem đoạn video và chọn từ thích hợp điền vào phụ đề đục lỗ: 「${clozeSentence}」`;
    } else {
      suggestedPrompt = "Lắng nghe đoạn âm thanh thoại và gõ lại chính xác từ vựng bạn nghe được.";
    }

    const metadata: QuestionMediaMetadataDto & Record<string, unknown> = {
      startTime: Math.round(startSec * 100) / 100,
      start_time: Math.round(startSec * 100) / 100,
      endTime: Math.round(endSec * 100) / 100,
      end_time: Math.round(endSec * 100) / 100,
      segmentId: segment.id,
      segment_id: segment.id,
      fullSentence: segment.text,
      full_sentence: segment.text,
      clozeSentence: clozeSentence,
      cloze_sentence: clozeSentence,
      vietnameseSub: segment.subtitle?.text || "",
      vietnamese_sub: segment.subtitle?.text || "",
      videoId: selectedVideo?.id || selectedVideoId,
      videoTitle: formattedTitle,
      targetWord: targetWord || "",
    };

    onSelectSegment({
      mediaUrl: fullPlayableUrl,
      mediaMetadata: metadata,
      suggestedPrompt,
      suggestedAnswer: targetWord || undefined,
      suggestedExplanation: segment.subtitle?.text || undefined,
      videoTitle: formattedTitle,
    });
  };

  // 7. Preview Player logic (Hỗ trợ cả Video & Audio che hình)
  const handleTogglePreview = () => {
    if (!chosenDisplay || !videoPlayerRef.current) return;
    const player = videoPlayerRef.current;

    if (previewResetTimerRef.current) {
      clearTimeout(previewResetTimerRef.current);
      previewResetTimerRef.current = null;
    }

    if (isPlayingPreview) {
      player.pause();
      setIsPlayingPreview(false);
      setIsBufferingPreview(false);
      return;
    }

    const effectiveEndTime = chosenDisplay.endTime + 0.45;

    if (player.currentTime >= effectiveEndTime - 0.1 || player.currentTime < chosenDisplay.startTime) {
      player.currentTime = chosenDisplay.startTime;
      setPreviewProgress(0);
    }

    player
      .play()
      .then(() => {
        setIsPlayingPreview(true);
      })
      .catch((err) => {
        console.warn("Không thể phát media preview:", err);
      });
  };

  const handlePreviewTimeUpdate = () => {
    if (!chosenDisplay || !videoPlayerRef.current) return;
    const player = videoPlayerRef.current;
    const effectiveEndTime = chosenDisplay.endTime + 0.45;

    if (player.currentTime >= effectiveEndTime || player.ended) {
      player.pause();
      setIsPlayingPreview(false);
      setIsBufferingPreview(false);
      setPreviewProgress(100);
      if (previewResetTimerRef.current) clearTimeout(previewResetTimerRef.current);
      previewResetTimerRef.current = setTimeout(() => {
        setPreviewProgress(0);
      }, 700);
      return;
    }

    const totalDuration = effectiveEndTime - chosenDisplay.startTime;
    const currentOffset = Math.max(0, player.currentTime - chosenDisplay.startTime);
    if (totalDuration > 0) {
      setPreviewProgress(Math.min(100, Math.max(0, (currentOffset / totalDuration) * 100)));
    }
  };

  const handlePreviewEnded = () => {
    setIsPlayingPreview(false);
    setIsBufferingPreview(false);
    setPreviewProgress(100);
    if (previewResetTimerRef.current) clearTimeout(previewResetTimerRef.current);
    previewResetTimerRef.current = setTimeout(() => {
      setPreviewProgress(0);
    }, 700);
  };

  const handleSeekPreview = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!chosenDisplay || !videoPlayerRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const effectiveEndTime = chosenDisplay.endTime + 0.45;
    const target = chosenDisplay.startTime + ratio * (effectiveEndTime - chosenDisplay.startTime);
    videoPlayerRef.current.currentTime = target;
    setPreviewProgress(ratio * 100);
    if (!isPlayingPreview) {
      videoPlayerRef.current
        .play()
        .then(() => setIsPlayingPreview(true))
        .catch(() => {});
    }
  };

  const stopPreview = () => {
    if (previewResetTimerRef.current) {
      clearTimeout(previewResetTimerRef.current);
      previewResetTimerRef.current = null;
    }
    if (videoPlayerRef.current) {
      videoPlayerRef.current.pause();
    }
    setIsPlayingPreview(false);
    setPreviewProgress(0);
  };

  // 8. Hủy chọn phân đoạn
  const handleClearChosen = () => {
    stopPreview();
    setChosenDisplay(null);
    setSelectedContext(null);
    setIsPickerExpanded(true);
    if (onClear) onClear();
  };

  // Format giây thành mm:ss.xx
  const formatSecDisplay = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 100);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(ms).padStart(2, "0")}`;
  };

  return (
    <div className="w-full space-y-3 p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#18232e]/60 border border-slate-200/90 dark:border-slate-700/80">
      {/* ── HEADER BỘ CHỌN ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {mediaType === "VIDEO" ? (
            <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              <Film className="w-4 h-4" />
            </div>
          ) : (
            <div className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Headphones className="w-4 h-4" />
            </div>
          )}
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <span>
                {mediaType === "VIDEO"
                  ? "Đoạn Video ngữ cảnh (VIDEO_CLOZE)"
                  : "Đoạn Audio hội thoại (AUDIO_DICTATION)"}
              </span>
              {mediaType === "AUDIO" && (
                <span className="text-[10px] px-1.5 py-0.5 rounded font-normal bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                  Ẩn khung hình video
                </span>
              )}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {mediaType === "VIDEO"
                ? "Xem video bài học để chọn từ điền vào phụ đề đục lỗ ( ? )"
                : "Nghe âm thanh để gõ lại từ vựng (Khung hình bị che để người học chỉ luyện nghe)"}
            </p>
          </div>
        </div>

        {chosenDisplay && (
          <button
            type="button"
            onClick={() => setIsPickerExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#5B8267] bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <span>{isPickerExpanded ? "Thu gọn" : "Đổi phân đoạn khác"}</span>
            {isPickerExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* ── CARD PHÂN ĐOẠN ĐÃ CHỌN (CHOSEN SEGMENT CARD) ── */}
      {chosenDisplay && (
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#151f28] border-2 border-[#5B8267]/40 dark:border-[#5B8267]/50 shadow-xs space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5 flex-1 min-w-0">
              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5B8267]/15 text-[#5B8267] text-[11px] font-bold">
                  <Check className="w-3 h-3" />
                  Đã chọn phân đoạn
                </span>

                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-mono font-medium">
                  <Clock className="w-3 h-3 text-[#5B8267]" />
                  {formatSecDisplay(chosenDisplay.startTime)} -{" "}
                  {formatSecDisplay(chosenDisplay.endTime)}
                </span>

                <span className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate max-w-xs">
                  {chosenDisplay.videoTitle}
                </span>
              </div>

              {/* Japanese Sentences */}
              <div className="space-y-1 pt-1">
                <p className="text-sm font-japanese font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  {chosenDisplay.clozeSentence}
                </p>
                {chosenDisplay.fullSentence !== chosenDisplay.clozeSentence && (
                  <p className="text-xs font-japanese text-slate-500 dark:text-slate-400">
                    Câu gốc: {chosenDisplay.fullSentence}
                  </p>
                )}
              </div>

              {/* Vietnamese Subtitle */}
              {chosenDisplay.translatedSentence && (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                  &ldquo;{chosenDisplay.translatedSentence}&rdquo;
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleClearChosen}
              className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              title="Hủy chọn phân đoạn này"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* ── BỘ PHÁT PREVIEW: HIỆN HÌNH (VIDEO) VS CHE HÌNH (AUDIO) ── */}
          {chosenDisplay.playableUrl && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              {/* ĐỐI VỚI VIDEO_CLOZE: Hiện màn hình video preview */}
              {mediaType === "VIDEO" ? (
                <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 max-h-48">
                  <video
                    ref={videoPlayerRef}
                    src={chosenDisplay.playableUrl}
                    preload="auto"
                    playsInline
                    onWaiting={() => setIsBufferingPreview(true)}
                    onPlaying={() => setIsBufferingPreview(false)}
                    onCanPlay={() => setIsBufferingPreview(false)}
                    onTimeUpdate={handlePreviewTimeUpdate}
                    onEnded={handlePreviewEnded}
                    className="w-full h-44 object-cover"
                  />
                  <div
                    onClick={handleTogglePreview}
                    className="absolute inset-0 bg-black/20 hover:bg-black/35 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <button
                      type="button"
                      className="w-10 h-10 rounded-full bg-[#5B8267] hover:bg-[#486751] text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105"
                    >
                      {isBufferingPreview ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : isPlayingPreview ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                /* ĐỐI VỚI AUDIO_DICTATION: Che/ẩn hoàn toàn khung hình video, chỉ hiện giao diện âm thanh */
                <div className="p-3.5 rounded-xl bg-slate-900 text-white flex items-center gap-3.5">
                  {/* Thẻ video ẩn dưới nền để lấy stream tiếng */}
                  <video
                    ref={videoPlayerRef}
                    src={chosenDisplay.playableUrl}
                    preload="auto"
                    onWaiting={() => setIsBufferingPreview(true)}
                    onPlaying={() => setIsBufferingPreview(false)}
                    onCanPlay={() => setIsBufferingPreview(false)}
                    onTimeUpdate={handlePreviewTimeUpdate}
                    onEnded={handlePreviewEnded}
                    className="hidden"
                  />

                  {/* Nút Play/Pause Audio */}
                  <button
                    type="button"
                    onClick={handleTogglePreview}
                    className="w-9 h-9 rounded-full bg-teal-500 hover:bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-md transition-transform hover:scale-105 cursor-pointer"
                    title={isBufferingPreview ? "Đang tải dữ liệu âm thanh..." : isPlayingPreview ? "Tạm dừng" : "Nghe thử âm thanh thoại"}
                  >
                    {isBufferingPreview ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isPlayingPreview ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>

                  {/* Thông tin Audio & Thanh tiến trình */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-teal-400">
                        <Headphones className="w-3.5 h-3.5" />
                        <span>Audio luyện nghe</span>
                        <span className="text-[10px] font-normal text-slate-400">
                          (Khung hình video đã được che)
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-medium text-teal-400/80">
                        {Math.round(previewProgress)}%
                      </span>
                    </div>

                    {/* Thanh tiến trình */}
                    <div
                      onClick={handleSeekPreview}
                      className="w-full h-2 bg-slate-800 rounded-full overflow-hidden p-[1px] cursor-pointer group"
                      title="Click để tua audio"
                    >
                      <div
                        className={cn(
                          "h-full bg-teal-400 rounded-full shadow-xs group-hover:bg-teal-300",
                          previewProgress === 0 ? "transition-none" : "transition-all duration-150 ease-out"
                        )}
                        style={{ width: `${previewProgress}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Progress bar info */}
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1">
                <span>Bắt đầu: {formatSecDisplay(chosenDisplay.startTime)}</span>
                <span>Kết thúc: {formatSecDisplay(chosenDisplay.endTime)}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── KHU VỰC CHỌN NGỮ CẢNH TỪ API MỚI HOẶC BỘ DUYỆT THỦ CÔNG ── */}
      {isPickerExpanded && (
        <div className="space-y-3 pt-1">
          {/* TRƯỜNG HỢP 1: Tải danh sách tự động từ API mới: GET /api/knowledge-meanings/{meaningId}/media-contexts */}
          {meaningId ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                  <span>
                    Đoạn video ngữ cảnh chứa từ vựng (Gợi ý tự động từ hệ thống):
                  </span>
                  {mediaContexts.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267]">
                      {mediaContexts.length} phân đoạn
                    </span>
                  )}
                </label>

                {/* Nút bật/tắt duyệt thủ công 15 video */}
                <button
                  type="button"
                  onClick={() => setShowManualBrowser((prev) => !prev)}
                  className="text-[11px] text-[#5B8267] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {showManualBrowser ? "Đóng bộ duyệt 15 bài học" : "Chọn thủ công từ 15 bài học..."}
                </button>
              </div>

              {/* Đang tải API mới */}
              {loadingContexts && (
                <div className="p-6 text-center bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <Loader2 className="w-5 h-5 animate-spin text-[#5B8267] mx-auto" />
                  <p className="text-xs text-slate-500">
                    Đang tìm các đoạn video bài học chứa từ vựng này...
                  </p>
                </div>
              )}

              {/* Lỗi API mới */}
              {!loadingContexts && contextsError && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>{contextsError} Bạn có thể chọn thủ công từ danh sách 15 video bài học bên dưới.</span>
                </div>
              )}

              {/* Danh sách các đoạn video từ API mới */}
              {!loadingContexts && mediaContexts.length > 0 && (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-2">
                  {mediaContexts.map((ctx) => {
                    const isSelected = selectedContext?.transcriptSegmentId === ctx.transcriptSegmentId;
                    return (
                      <div
                        key={ctx.transcriptSegmentId}
                        onClick={() => handleSelectMediaContext(ctx)}
                        className={cn(
                          "p-2.5 rounded-xl border transition-all cursor-pointer text-left space-y-1.5",
                          isSelected
                            ? "bg-[#5B8267]/10 border-[#5B8267] shadow-xs"
                            : "bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800 hover:bg-[#5B8267]/5 hover:border-[#5B8267]/40"
                        )}
                      >
                        {/* Header của thẻ */}
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                            {formatVideoLessonTitle(ctx.videoTitle).displayTitle}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1 shrink-0">
                            <Clock className="w-3 h-3 text-[#5B8267]" />
                            {formatSecDisplay(ctx.startTime)} - {formatSecDisplay(ctx.endTime)}
                          </span>
                        </div>

                        {/* Câu đục lỗ & Dịch nghĩa */}
                        <p className="text-xs sm:text-sm font-japanese font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                          {ctx.clozeSentence.includes("( ? )") ? (
                            <>
                              {ctx.clozeSentence.split("( ? )").map((part, i, arr) => (
                                <React.Fragment key={i}>
                                  {part}
                                  {i < arr.length - 1 && (
                                    <span className="px-1.5 py-0.5 rounded bg-[#5B8267]/20 text-[#5B8267] font-bold mx-0.5">
                                      ( ? )
                                    </span>
                                  )}
                                </React.Fragment>
                              ))}
                            </>
                          ) : (
                            ctx.clozeSentence
                          )}
                        </p>

                        {ctx.translatedSentence && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                            &ldquo;{ctx.translatedSentence}&rdquo;
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Trường hợp API mới trả về rỗng (Từ vựng chưa có trong video nào) */}
              {!loadingContexts && mediaContexts.length === 0 && !contextsError && (
                <div className="p-4 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] space-y-1.5">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Từ vựng này chưa xuất hiện trong các đoạn video bài học hiện có.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowManualBrowser(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B8267] hover:underline cursor-pointer"
                  >
                    <span>Mở bộ duyệt 15 bài học để chọn thủ công</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 text-center rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 text-xs text-slate-400">
              Vui lòng tìm và chọn Từ vựng mục tiêu ở cột bên phải trước để hệ thống tự động tải các đoạn video ngữ cảnh tương ứng.
            </div>
          )}

          {/* TRƯỜNG HỢP 2: BỘ DUYỆT THỦ CÔNG 15 BÀI HỌC (FALLBACK) */}
          {showManualBrowser && (
            <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Video className="w-3.5 h-3.5 text-[#5B8267]" />
                    Chọn bài học thủ công (15 bài video hệ thống):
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
                  <option value="">-- Chọn 1 trong 15 bài học hệ thống --</option>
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

              {selectedVideoId && (
                <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                      Chọn phân đoạn lời thoại:
                    </label>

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

                  {loadingTranscript && (
                    <div className="p-6 text-center bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <Loader2 className="w-5 h-5 animate-spin text-[#5B8267] mx-auto" />
                      <p className="text-xs text-slate-500">Đang tải phụ đề...</p>
                    </div>
                  )}

                  {!loadingTranscript && transcriptLines.length > 0 && (
                    <div className="max-h-60 overflow-y-auto space-y-2 pr-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-2">
                      {transcriptLines
                        .filter((line) => {
                          const q = searchQuery.trim().toLowerCase();
                          return (
                            !q ||
                            (line.text || "").toLowerCase().includes(q) ||
                            (line.subtitle?.text || "").toLowerCase().includes(q)
                          );
                        })
                        .map((line) => (
                          <div
                            key={line.id}
                            onClick={() => handleSelectManualSegment(line)}
                            className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267] hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer text-left space-y-1"
                          >
                            <div className="flex items-center justify-between text-[10px] text-slate-500">
                              <span className="font-mono font-bold">#{line.sequence}</span>
                              <span className="font-mono">
                                {formatTimeSpanDisplay(line.startTime)} -{" "}
                                {formatTimeSpanDisplay(line.endTime)}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm font-japanese font-medium text-slate-900 dark:text-slate-100">
                              {line.text}
                            </p>
                            {line.subtitle?.text && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                                {line.subtitle.text}
                              </p>
                            )}
                          </div>
                        ))}
                    </div>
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
