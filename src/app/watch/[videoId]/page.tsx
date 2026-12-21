"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Home,
  ChevronRight,
  Film,
  Tag,
  Layers,
  CheckCircle2,
  User,
} from "lucide-react";
import { VideoDescriptionCard } from "@/components/video/video-description-card";
import { WordToken, WatchTabType, SubtitleItem } from "@/types/watch";
import {
  VideoPlayer,
  VideoPlayerController,
  formatTime,
} from "@/components/watch/video-player";
import {
  extractYouTubeVideoId,
  sliceYouTubeStoryboardFrame,
} from "@/lib/youtube";
import { SubtitleDisplay } from "@/components/watch/subtitle-display";
import { ContextualPanel } from "@/components/watch/contextual-panel";
import { LearnerLearningUnitModal } from "@/components/watch/learner-learning-unit-modal";
import toast, { Toaster } from "react-hot-toast";
import { BelowSubtitleRecommendations } from "@/components/watch/below-subtitle-recommendations";
import { VideoCompletionCelebration } from "@/components/watch/video-completion-celebration";
import { cn } from "@/lib/utils";
import {
  videoApi,
  speakerApi,
  videoTrackingApi,
  learningUnitApi,
  proficiencyLevelApi,
} from "@/api";
import { LearnerVideoItem } from "@/types/video-api";
import { KrashenVideoRecommendationDto } from "@/types/video-tracking";
import { LearningUnitSummaryDto } from "@/types/learning-unit";
import { ProficiencyLevelResponse } from "@/types/proficiency-level";
import {
  fetchLearnerTranscript,
  mapLearnerTranscriptToSubtitleItems,
  buildTokensFromLearningUnits,
  normalizeJlptLevelLabel,
  extractRawProficiencyLevel,
} from "@/services/learner-transcript-service";
import { watchHistoryService } from "@/services/watch-history-service";

interface WatchPageProps {
  params: {
    videoId: string;
  };
}

export default function WatchVideoPage({ params }: WatchPageProps) {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCinematic, setIsCinematic] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeSubtitleId, setActiveSubtitleId] = useState<string>("");
  const [selectedToken, setSelectedToken] = useState<WordToken | null>(null);
  const [activeTab, setActiveTab] = useState<WatchTabType>("transcript");
  const [realVideo, setRealVideo] = useState<LearnerVideoItem | null>(null);
  const [transcriptSubtitles, setTranscriptSubtitles] = useState<SubtitleItem[]>([]);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [showTranslation, setShowTranslation] = useState<boolean>(true);
  const [savedItemsSyncKey, setSavedItemsSyncKey] = useState<number>(0);
  const [viewingLearningUnit, setViewingLearningUnit] = useState<{
    segmentId: string;
    learningUnitId: string;
  } | null>(null);

  // Danh sách các video trong cùng chuỗi bài học (Series)
  const [seriesVideos, setSeriesVideos] = useState<LearnerVideoItem[]>([]);
  const [isRealVideoLoaded, setIsRealVideoLoaded] = useState<boolean>(false);
  // Danh sách video đề xuất từ Backend (ability -> nếu chưa đủ dữ liệu thì gọi interest)
  const [krashenRecommendations, setKrashenRecommendations] = useState<KrashenVideoRecommendationDto[]>([]);
  const [recommendationStrategy, setRecommendationStrategy] = useState<string>("");
  const [isRecLoading, setIsRecLoading] = useState<boolean>(false);
  const [recError, setRecError] = useState<string | null>(null);
  const [recRetryNonce, setRecRetryNonce] = useState<number>(0);
  const [isRecommendationDismissed, setIsRecommendationDismissed] = useState<boolean>(false);
  const [resumePromptSecond, setResumePromptSecond] = useState<number | null>(null);
  const [resumeCoveragePercent, setResumeCoveragePercent] = useState<number>(0);

  const searchParams = useSearchParams();
  const initialTimeParam = searchParams?.get("t");
  const initialSeekTime = useMemo(() => {
    if (!initialTimeParam) return null;
    const parsed = parseFloat(initialTimeParam);
    return !isNaN(parsed) && parsed > 0 ? parsed : null;
  }, [initialTimeParam]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerControllerRef = useRef<VideoPlayerController | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const playbackRateRef = useRef<number>(1.0);
  const recommendationContainerRef = useRef<HTMLDivElement | null>(null);
  const [isCapturingYouTubeFrame, setIsCapturingYouTubeFrame] =
    useState<boolean>(false);

  // Fetch watch progress from Backend for Resume support (GET /api/tracking/videos/{videoId}/watch-progress)
  useEffect(() => {
    let isMounted = true;
    if (!params.videoId) return;

    videoTrackingApi
      .getVideoWatchProgress(params.videoId)
      .then((res) => {
        if (!isMounted || !res) return;
        if (res.isCompleted) {
          isVideoCompletedRef.current = true;
          hasCelebratedCompletionRef.current = true;
          setIsVideoCompleted(true);
        }
        if (!initialTimeParam && res.lastWatchedSecond >= 3 && !res.isCompleted) {
          setResumePromptSecond(res.lastWatchedSecond);
          setResumeCoveragePercent(Math.round((res.completionRate || 0) * 100));
        }
      })
      .catch(() => {
        // Fallback to localStorage watchHistoryService if offline
        const localItem = watchHistoryService.getByVideoId(params.videoId);
        if (isMounted && localItem) {
          if (localItem.watchCoveragePercent >= 90) {
            isVideoCompletedRef.current = true;
            hasCelebratedCompletionRef.current = true;
            setIsVideoCompleted(true);
          } else if (!initialTimeParam && localItem.lastPosition >= 3) {
            setResumePromptSecond(localItem.lastPosition);
            setResumeCoveragePercent(localItem.watchCoveragePercent);
          }
        }
      });

    return () => {
      isMounted = false;
    };
  }, [params.videoId, initialTimeParam]);

  // Fetch real video from backend API if available
  useEffect(() => {
    let isMounted = true;
    setIsRealVideoLoaded(false);
    setRealVideo(null);
    if (!params.videoId) {
      setIsRealVideoLoaded(true);
      return;
    }

    videoApi
      .getVideoById(params.videoId)
      .then((res) => {
        if (isMounted && res) {
          setRealVideo(res);
        }
      })
      .catch((err) => {
        console.warn("Không thể tải chi tiết video từ API:", err);
      })
      .finally(() => {
        if (isMounted) {
          setIsRealVideoLoaded(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [params.videoId]);

  // Tải danh sách video cùng chuỗi bài học (Series) nếu video hiện tại thuộc series
  useEffect(() => {
    let isMounted = true;
    const seriesId = realVideo?.series?.id;
    if (!seriesId || realVideo?.series?.isActive === false) {
      setSeriesVideos([]);
      return;
    }

    videoApi
      .getCuratedVideos({ seriesId, pageSize: 50 })
      .then((res) => {
        if (!isMounted) return;
        const items = Array.isArray(res?.items) ? res.items : [];
        const approved = items.filter((it) => {
          const statusStr = String(it.status ?? "").toLowerCase().trim();
          return (
            statusStr === "6" ||
            ["ready", "approved", "completed", "published"].includes(statusStr) ||
            (String(it.sourceType ?? "").toLowerCase() === "curated" &&
              !["draft", "rejected", "pending"].includes(statusStr))
          );
        });
        setSeriesVideos(approved);
      })
      .catch(() => {
        videoApi
          .getAllVideos({ seriesId, pageSize: 50 })
          .then((res) => {
            if (!isMounted) return;
            const items = Array.isArray(res?.items) ? res.items : [];
            const approved = items.filter((it) => {
              const statusStr = String(it.status ?? "").toLowerCase().trim();
              return (
                statusStr === "6" ||
                ["ready", "approved", "completed", "published"].includes(statusStr)
              );
            });
            setSeriesVideos(approved);
          })
          .catch(() => {
            if (isMounted) setSeriesVideos([]);
          });
      });

    return () => {
      isMounted = false;
    };
  }, [realVideo?.series?.id, realVideo?.series?.isActive]);

  // Reset trạng thái đóng gợi ý & dữ liệu đề xuất khi đổi video
  const recRequestSeqRef = useRef<number>(0);
  const loadedRecKeyRef = useRef<string | null>(null);

  useEffect(() => {
    setIsRecommendationDismissed(false);
    setHasReachedVideoEnd(false);
    setKrashenRecommendations([]);
    setRecommendationStrategy("");
    setRecError(null);
    setIsRecLoading(false);
    loadedRecKeyRef.current = null;
  }, [params.videoId]);

  // Fetch Learner Transcript endpoint: GET /api/videos/{videoId}/transcript/learning
  useEffect(() => {
    let isMounted = true;
    if (!params.videoId) return;

    const fetchAllVideoLearningUnits = async (
      videoId: string
    ): Promise<LearningUnitSummaryDto[]> => {
      const collected: LearningUnitSummaryDto[] = [];
      try {
        const firstPage = await learningUnitApi.getVideoLearningUnits(videoId, {
          pageNumber: 1,
          pageSize: 100,
        });
        if (Array.isArray(firstPage?.items)) {
          collected.push(...firstPage.items);
        }
        const totalPages = Math.min(firstPage?.totalPages || 1, 10);
        if (totalPages > 1) {
          const restPages = await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              learningUnitApi
                .getVideoLearningUnits(videoId, { pageNumber: i + 2, pageSize: 100 })
                .catch(() => null)
            )
          );
          restPages.forEach((res) => {
            if (Array.isArray(res?.items)) {
              collected.push(...res.items);
            }
          });
        }
      } catch {
        // Bỏ qua nếu video chưa có learning units hoặc không truy cập được
      }
      return collected;
    };

    // Fetch transcript, video speakers, system speakers, learning units & proficiency levels concurrently
    Promise.allSettled([
      fetchLearnerTranscript(params.videoId),
      speakerApi.getVideoSpeakers(params.videoId).catch(() => []),
      speakerApi.getSpeakers({ pageSize: 100 }).catch(() => ({ items: [] })),
      fetchAllVideoLearningUnits(params.videoId),
      proficiencyLevelApi.getAll().catch(() => [] as ProficiencyLevelResponse[]),
    ]).then(([transcriptRes, videoSpeakersRes, allSpeakersRes, learningUnitsRes, proficiencyLevelsRes]) => {
      if (!isMounted) return;

      const speakerNameMap = new Map<string, string>();
      const speakerAvatarMap = new Map<string, string>();
      const speakerColorMap = new Map<string, string>();

      // 1. Map from video speakers
      if (videoSpeakersRes.status === "fulfilled" && Array.isArray(videoSpeakersRes.value)) {
        videoSpeakersRes.value.forEach((spk) => {
          if (spk.id && spk.avatarUrl) speakerAvatarMap.set(spk.id, spk.avatarUrl);
          if (spk.name && spk.avatarUrl) speakerAvatarMap.set(spk.name, spk.avatarUrl);
          if (spk.id && spk.themeColor) speakerColorMap.set(spk.id, spk.themeColor);
          if (spk.name && spk.themeColor) speakerColorMap.set(spk.name, spk.themeColor);
          if (spk.id && spk.name) speakerNameMap.set(spk.id, spk.name);
        });
      }

      // 2. Map from system speakers
      if (allSpeakersRes.status === "fulfilled" && allSpeakersRes.value?.items) {
        allSpeakersRes.value.items.forEach((spk) => {
          if (spk.id && spk.avatarUrl && !speakerAvatarMap.has(spk.id)) {
            speakerAvatarMap.set(spk.id, spk.avatarUrl);
          }
          if (spk.name && spk.avatarUrl && !speakerAvatarMap.has(spk.name)) {
            speakerAvatarMap.set(spk.name, spk.avatarUrl);
          }
          if (spk.id && spk.themeColor && !speakerColorMap.has(spk.id)) {
            speakerColorMap.set(spk.id, spk.themeColor);
          }
          if (spk.name && spk.themeColor && !speakerColorMap.has(spk.name)) {
            speakerColorMap.set(spk.name, spk.themeColor);
          }
          if (spk.id && spk.name && !speakerNameMap.has(spk.id)) {
            speakerNameMap.set(spk.id, spk.name);
          }
        });
      }

      // 3. Fallback từ localStorage curator nếu vừa được gán vai
      if (typeof window !== "undefined") {
        try {
          const localCuesRaw = localStorage.getItem(`curator_cues_${params.videoId}`);
          if (localCuesRaw) {
            const localCues = JSON.parse(localCuesRaw);
            if (Array.isArray(localCues)) {
              localCues.forEach((c: any) => {
                const ts = c.originalSegment?.transcriptSpeaker;
                if (ts && ts.name && ts.name !== "Chưa gán vai" && !ts.name.toLowerCase().startsWith("spk_")) {
                  if (ts.id) speakerNameMap.set(ts.id, ts.name);
                  if (ts.speakerLabel) speakerNameMap.set(ts.speakerLabel, ts.name);
                  if (c.speakerId) speakerNameMap.set(c.speakerId, ts.name);

                  const avatar = ts.avatarKey || ts.avatarUrl;
                  if (avatar) {
                    if (ts.id) speakerAvatarMap.set(ts.id, avatar);
                    if (ts.speakerLabel) speakerAvatarMap.set(ts.speakerLabel, avatar);
                    speakerAvatarMap.set(ts.name, avatar);
                  }

                  const color = ts.themeColor || ts.badgeColor;
                  if (color) {
                    if (ts.id) speakerColorMap.set(ts.id, color);
                    if (ts.speakerLabel) speakerColorMap.set(ts.speakerLabel, color);
                    speakerColorMap.set(ts.name, color);
                  }
                }
              });
            }
          }
        } catch (_) {}
      }

      if (transcriptRes.status === "fulfilled" && transcriptRes.value?.items && transcriptRes.value.items.length > 0) {
        const mapped = mapLearnerTranscriptToSubtitleItems(transcriptRes.value.items);

        const proficiencyLevels: ProficiencyLevelResponse[] =
          proficiencyLevelsRes.status === "fulfilled" && Array.isArray(proficiencyLevelsRes.value)
            ? proficiencyLevelsRes.value
            : [];
        const unitSummaries: LearningUnitSummaryDto[] =
          learningUnitsRes.status === "fulfilled" && Array.isArray(learningUnitsRes.value)
            ? learningUnitsRes.value
            : [];

        const summaryById = new Map<string, LearningUnitSummaryDto>();
        const summaryBySegExpr = new Map<string, LearningUnitSummaryDto>();
        const summaryByExpr = new Map<string, LearningUnitSummaryDto>();
        unitSummaries.forEach((summary) => {
          if (summary.id) summaryById.set(summary.id, summary);
          const expr = summary.knowledgeUnit?.expression?.trim();
          if (expr) {
            if (summary.transcriptSegmentId) {
              summaryBySegExpr.set(`${summary.transcriptSegmentId}::${expr}`, summary);
            }
            if (!summaryByExpr.has(expr)) {
              summaryByExpr.set(expr, summary);
            }
          }
        });

        // Bổ sung name, avatarUrl, themeColor & dữ liệu JLPT/LearningUnit mới nhất từ API
        const enriched = mapped.map((sub) => {
          const enrichedUnits = sub.learningUnits?.map((lu) => {
            const expr = lu.expression?.trim();
            const matchedSummary =
              summaryById.get(lu.id) ||
              (expr
                ? summaryBySegExpr.get(`${sub.id}::${expr}`) ||
                  summaryBySegExpr.get(`${lu.transcriptSegmentId}::${expr}`) ||
                  summaryByExpr.get(expr)
                : undefined);

            const resolvedJlpt =
              normalizeJlptLevelLabel(
                extractRawProficiencyLevel(matchedSummary),
                proficiencyLevels
              ) ||
              normalizeJlptLevelLabel(lu.jlptLevel, proficiencyLevels) ||
              "";

            return {
              ...lu,
              meaningId: matchedSummary?.knowledgeMeaning?.id || lu.meaningId,
              collection:
                matchedSummary?.knowledgeUnit?.knowledgeCollection?.name || lu.collection,
              type: matchedSummary?.knowledgeUnit?.knowledgeType || lu.type,
              reading: matchedSummary?.knowledgeUnit?.reading || lu.reading,
              meaning: matchedSummary?.knowledgeMeaning?.meaning || lu.meaning,
              japaneseMeaning:
                matchedSummary?.knowledgeMeaning?.japaneseMeaning ?? lu.japaneseMeaning,
              description:
                matchedSummary?.knowledgeMeaning?.description ?? lu.description,
              jlptLevel: resolvedJlpt,
              isKnowledgeUnitActive:
                typeof matchedSummary?.knowledgeUnit?.isActive === "boolean"
                  ? matchedSummary.knowledgeUnit.isActive
                  : lu.isKnowledgeUnitActive,
            };
          });

          const refreshedTokens = enrichedUnits
            ? buildTokensFromLearningUnits(sub.id, sub.japanese, enrichedUnits)
            : sub.tokens;

          if (!sub.speaker) {
            return {
              ...sub,
              learningUnits: enrichedUnits,
              tokens: refreshedTokens,
            };
          }

          const currentName = sub.speaker.name;
          const isCurrentUnassigned =
            !currentName ||
            currentName === "Chưa gán vai" ||
            currentName.toLowerCase().startsWith("spk_");

          const matchedName =
            (!isCurrentUnassigned ? currentName : undefined) ||
            (sub.speaker.id ? speakerNameMap.get(sub.speaker.id) : undefined) ||
            (sub.speaker.speakerLabel ? speakerNameMap.get(sub.speaker.speakerLabel) : undefined);

          const finalName = matchedName || currentName;

          const matchedAvatar =
            sub.speaker.avatarUrl ||
            (sub.speaker.id ? speakerAvatarMap.get(sub.speaker.id) : undefined) ||
            (sub.speaker.speakerLabel ? speakerAvatarMap.get(sub.speaker.speakerLabel) : undefined) ||
            (finalName ? speakerAvatarMap.get(finalName) : undefined);

          const matchedColor =
            sub.speaker.themeColor ||
            (sub.speaker.id ? speakerColorMap.get(sub.speaker.id) : undefined) ||
            (sub.speaker.speakerLabel ? speakerColorMap.get(sub.speaker.speakerLabel) : undefined) ||
            (finalName ? speakerColorMap.get(finalName) : undefined);

          return {
            ...sub,
            learningUnits: enrichedUnits,
            tokens: refreshedTokens,
            speaker: {
              ...sub.speaker,
              name: finalName,
              avatarUrl: matchedAvatar || sub.speaker.avatarUrl,
              themeColor: matchedColor || sub.speaker.themeColor,
            },
          };
        });

        setTranscriptSubtitles(enriched);
        if (enriched.length > 0) {
          const targetSec = initialSeekTime ?? 0;
          if (targetSec > 0) {
            const matched =
              enriched.find((sub) => {
                const start = sub.timeInSeconds;
                const end = sub.timeInSeconds + (sub.durationInSeconds || 5);
                return targetSec >= start && targetSec < end;
              }) ||
              [...enriched].reverse().find((sub) => sub.timeInSeconds <= targetSec) ||
              enriched[0];
            setActiveSubtitleId(matched.id);
          } else {
            setActiveSubtitleId(enriched[0].id);
          }
        }
      } else {
        setTranscriptSubtitles([]);
        setActiveSubtitleId("");
      }
    }).catch((err) => {
      console.warn("Không thể tải transcript học tập từ API:", err);
      setTranscriptSubtitles([]);
      setActiveSubtitleId("");
    });

    return () => {
      isMounted = false;
    };
  }, [params.videoId]);

  // Resolve playable video URL
  const resolvedVideoUrl = useMemo(() => {
    if (!realVideo) {
      return "";
    }

    // 1. Direct sourceUrl (YouTube or direct video link)
    if (realVideo.sourceUrl && realVideo.sourceUrl.trim().length > 0) {
      return realVideo.sourceUrl.trim();
    }

    // 2. Video asset from mediaAssets
    const videoAsset = realVideo.mediaAssets?.find(
      (a) =>
        a.mediaType?.toLowerCase() === "video" ||
        a.contentType?.toLowerCase().startsWith("video/")
    );
    const rawVideoKey = videoAsset?.storageKey || "";
    if (rawVideoKey) {
      if (
        rawVideoKey.startsWith("http://") ||
        rawVideoKey.startsWith("https://") ||
        rawVideoKey.startsWith("blob:")
      ) {
        return rawVideoKey;
      }
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
      return `${baseUrl}/${rawVideoKey.replace(/^\/+/, "")}`;
    }

    return "";
  }, [realVideo]);

  // Direct video asset URL from mediaAssets if backend stored a downloadable video alongside sourceUrl
  const resolvedMediaVideoUrl = useMemo(() => {
    const videoAsset = realVideo?.mediaAssets?.find(
      (a) =>
        a.mediaType?.toLowerCase() === "video" ||
        a.contentType?.toLowerCase().startsWith("video/")
    );
    const rawKey = videoAsset?.storageKey || "";
    if (!rawKey) return "";
    if (
      rawKey.startsWith("http://") ||
      rawKey.startsWith("https://") ||
      rawKey.startsWith("blob:")
    ) {
      return rawKey;
    }
    const baseUrl =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
    return `${baseUrl}/${rawKey.replace(/^\/+/, "")}`;
  }, [realVideo]);

  // Sync initial display currentTime from ?t=... (actual media seek is applied safely inside VideoPlayer once metadata/iframe is ready)
  useEffect(() => {
    if (initialSeekTime !== null) {
      setCurrentTime(initialSeekTime);
    }
  }, [initialSeekTime]);

  const video = useMemo(() => {
    const thumbAsset = realVideo?.mediaAssets?.find(
      (a) =>
        a.mediaType?.toLowerCase() === "thumbnail" ||
        a.contentType?.toLowerCase().startsWith("image/")
    );
    const rawThumb = thumbAsset?.storageKey || realVideo?.series?.thumbnailKey || "";
    let thumbnail = "";
    if (rawThumb) {
      if (
        rawThumb.startsWith("http://") ||
        rawThumb.startsWith("https://") ||
        rawThumb.startsWith("blob:")
      ) {
        thumbnail = rawThumb;
      } else {
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
        thumbnail = `${baseUrl}/${rawThumb.replace(/^\/+/, "")}`;
      }
    }

    return {
      id: realVideo?.id || params.videoId,
      title: realVideo?.title || "Video bài học",
      description: realVideo?.description || "",
      duration: realVideo?.duration || "00:00",
      thumbnail,
      videoUrl: resolvedVideoUrl,
      subtitles: [],
    };
  }, [realVideo, params.videoId, resolvedVideoUrl]);

  const totalDurationSeconds = useMemo(() => {
    const durStr = realVideo?.duration || video.duration || "00:00";
    const parts = durStr.split(":").map((p) => parseInt(p, 10) || 0);
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    } else if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    }
    return 0;
  }, [realVideo, video.duration]);

  // Thời lượng hiệu lực thực tế để tính tỷ lệ tiến độ xem video
  const effectiveDuration = duration > 0 ? duration : totalDurationSeconds;

  const [isVideoCompleted, setIsVideoCompleted] = useState(false);
  const [celebrationTriggerKey, setCelebrationTriggerKey] = useState(0);
  const isVideoCompletedRef = useRef(false);
  const hasCelebratedCompletionRef = useRef(false);
  const isCheckingCompletionRef = useRef(false);
  const [hasReachedVideoEnd, setHasReachedVideoEnd] = useState(false);

  useEffect(() => {
    isVideoCompletedRef.current = false;
    hasCelebratedCompletionRef.current = false;
    isCheckingCompletionRef.current = false;
    setIsVideoCompleted(false);
    setHasReachedVideoEnd(false);
    setCelebrationTriggerKey(0);
  }, [params.videoId]);

  const markVideoCompleted = useCallback((shouldCelebrate: boolean) => {
    const wasAlreadyCompleted = isVideoCompletedRef.current;
    isVideoCompletedRef.current = true;
    setIsVideoCompleted(true);
    setResumePromptSecond(null);
    if (
      shouldCelebrate &&
      !wasAlreadyCompleted &&
      !hasCelebratedCompletionRef.current
    ) {
      hasCelebratedCompletionRef.current = true;
      setCelebrationTriggerKey((prev) => prev + 1);
      toast.success("🎉 おめでとう！ Bạn đã hoàn thành video này!", {
        duration: 4500,
      });
    }
  }, []);

  const syncCompletionFromHeartbeat = useCallback(
    (
      res: { isCompleted?: boolean } | null | undefined,
      checkProgressIfMissing: boolean
    ) => {
      if (res?.isCompleted === true) {
        markVideoCompleted(true);
        return;
      }
      // Fallback tương thích khi BE chưa trả field isCompleted trong heartbeat response
      if (
        res?.isCompleted === undefined &&
        checkProgressIfMissing &&
        !isVideoCompletedRef.current &&
        !isCheckingCompletionRef.current &&
        params.videoId
      ) {
        isCheckingCompletionRef.current = true;
        videoTrackingApi
          .getVideoWatchProgress(params.videoId)
          .then((progressRes) => {
            if (progressRes?.isCompleted) {
              markVideoCompleted(true);
            }
          })
          .catch(() => {})
          .finally(() => {
            isCheckingCompletionRef.current = false;
          });
      }
    },
    [markVideoCompleted, params.videoId]
  );

  // Chỉ hiện và cuộn xuống khối đề xuất khi video phát hết (onEnded),
  // tách biệt hoàn toàn với isVideoCompleted (xác nhận xem thực 90% từ BE để gắn badge "Đã xem xong").
  const isRecommendationVisible = hasReachedVideoEnd;

  // Chỉ gọi API đề xuất khi tới cuối video và đã tải metadata video (tránh gọi thừa / thiếu excludeSeriesId)
  useEffect(() => {
    if (!isRecommendationVisible || !isRealVideoLoaded || !params.videoId) return;

    const excludeSeriesId = realVideo?.series?.id || undefined;
    const requestKey = `${params.videoId}|${excludeSeriesId ?? ""}|${recRetryNonce}`;
    if (loadedRecKeyRef.current === requestKey) return;
    loadedRecKeyRef.current = requestKey;

    const seq = ++recRequestSeqRef.current;
    let isMounted = true;

    const loadRecommendations = async () => {
      setIsRecLoading(true);
      setRecError(null);

      try {
        const abilityRes = await videoTrackingApi.getVideoRecommendations({
          mode: "ability",
          limit: 4,
          excludeVideoId: params.videoId,
          excludeSeriesId,
        });

        if (!isMounted || seq !== recRequestSeqRef.current) return;

        if (!abilityRes.hasEnoughLearningData) {
          const interestRes = await videoTrackingApi.getVideoRecommendations({
            mode: "interest",
            limit: 4,
            excludeVideoId: params.videoId,
            excludeSeriesId,
          });

          if (!isMounted || seq !== recRequestSeqRef.current) return;

          setKrashenRecommendations(interestRes.items || []);
          setRecommendationStrategy(interestRes.recommendationStrategy || "interest");
        } else {
          setKrashenRecommendations(abilityRes.items || []);
          setRecommendationStrategy(abilityRes.recommendationStrategy || "ability");
        }
      } catch {
        if (!isMounted || seq !== recRequestSeqRef.current) return;
        setKrashenRecommendations([]);
        setRecommendationStrategy("");
        setRecError("Không thể tải danh sách video đề xuất. Vui lòng thử lại.");
        loadedRecKeyRef.current = null;
      } finally {
        if (isMounted && seq === recRequestSeqRef.current) {
          setIsRecLoading(false);
        }
      }
    };

    loadRecommendations();

    return () => {
      isMounted = false;
    };
  }, [isRecommendationVisible, isRealVideoLoaded, params.videoId, realVideo?.series?.id, recRetryNonce]);

  // Tự động cuộn nhẹ tới khu vực đề xuất khi tới cuối video
  useEffect(() => {
    if (!isRecommendationVisible || isRecommendationDismissed) return;
    if (recommendationContainerRef.current) {
      recommendationContainerRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [isRecommendationVisible, isRecommendationDismissed]);

  // Danh sách phụ đề đang kích hoạt: Chỉ sử dụng dữ liệu transcript học tập thực tế từ API
  const activeSubtitles = useMemo(() => {
    return transcriptSubtitles;
  }, [transcriptSubtitles]);

  // Gentle initial skeleton load transition
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  // Currently active subtitle item based on activeSubtitleId
  const currentSubtitle = useMemo(() => {
    return (
      activeSubtitles.find((sub) => sub.id === activeSubtitleId) ||
      activeSubtitles[0] || {
        id: "empty",
        sequence: 0,
        timestamp: "00:00",
        timeInSeconds: 0,
        durationInSeconds: 0,
        japanese: "",
        vietnamese: "",
        tokens: [],
      }
    );
  }, [activeSubtitles, activeSubtitleId]);

  // ── Thông tin siêu dữ liệu video (chuẩn Curator để hiển thị Info Card và Breadcrumb) ──
  const isCurated = useMemo(() => {
    if (realVideo?.sourceType) {
      return realVideo.sourceType.toLowerCase() === "curated";
    }
    return (
      !realVideo?.learner?.fullName ||
      /curator|biên tập|tuyển chọn|admin/i.test(realVideo?.learner?.fullName || "")
    );
  }, [realVideo]);

  const videoLastUpdatedAt = realVideo?.updatedAt ?? realVideo?.createdAt;
  const isVideoReportDisabled =
    !isCurated &&
    videoLastUpdatedAt != null &&
    Date.now() - new Date(videoLastUpdatedAt).getTime() > 24 * 60 * 60 * 1000;

  const categoryName = realVideo?.contentCategory?.name || "Chưa phân loại";
  const seriesName = realVideo?.series?.name || realVideo?.series?.japaneseName;
  const seriesId = realVideo?.series?.id || realVideo?.series?.slug;

  // ── Tracking dải thời gian xem thực tế: "Xem đến đâu - Chạm từ vựng đến đó" ──
  const playbackSegmentStartRef = useRef<number | null>(null);
  const lastPlaybackTimeRef = useRef<number | null>(null);
  const lastFlushedEndRef = useRef<number | null>(null);

  const flushPlaybackSegment = useCallback(() => {
    if (
      playbackSegmentStartRef.current !== null &&
      lastPlaybackTimeRef.current !== null &&
      lastPlaybackTimeRef.current > playbackSegmentStartRef.current &&
      realVideo
    ) {
      const start = playbackSegmentStartRef.current;
      const end = lastPlaybackTimeRef.current;
      const deltaSeconds = end - start;
      const playbackRate =
        videoRef.current?.playbackRate || playbackRateRef.current || 1.0;

      const continuesPriorSegment =
        lastFlushedEndRef.current !== null &&
        Math.abs(start - lastFlushedEndRef.current) <= 1.0;

      // Dwell Guard: >= 1.0s, or >= 0.25s when seamlessly continuing from the last flushed end (e.g., pause/resume)
      if (deltaSeconds >= 1.0 || (continuesPriorSegment && deltaSeconds >= 0.25)) {
        lastFlushedEndRef.current = end;
        const unitsList = activeSubtitles.flatMap((sub) =>
          (sub.tokens || [])
            .filter((tok) => tok.meaningId || tok.jlpt || tok.meaning)
            .map((tok) => ({
              id: tok.id || `${tok.kanji}-${sub.timeInSeconds}`,
              expression: tok.kanji,
              reading: tok.furigana,
              meaningVi: tok.meaning || sub.vietnamese,
              jlptLevel: tok.jlpt || undefined,
              pos: tok.partOfSpeech,
              startTime: sub.timeInSeconds,
              endTime: sub.timeInSeconds + (sub.durationInSeconds || 4),
              cueText: sub.japanese,
            }))
        );

        watchHistoryService.recordPlayback({
          videoId: params.videoId,
          videoTitle: realVideo.title,
          japaneseTitle: realVideo.series?.japaneseName,
          thumbnail:
            video.thumbnail ||
            "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=800&auto=format&fit=crop",
          duration: duration || totalDurationSeconds || 600,
          seriesTitle: realVideo.series?.name,
          categoryName: realVideo.contentCategory?.name,
          start,
          end,
          allUnits: unitsList,
        });

        videoTrackingApi
          .recordWatchHeartbeat(params.videoId, {
            currentPositionSeconds: Math.round(end * 100) / 100,
            watchedRange: {
              startSeconds: Math.round(start * 100) / 100,
              endSeconds: Math.round(end * 100) / 100,
            },
            playbackRate,
            videoDurationSeconds:
              duration > 1 ? Math.round(duration * 100) / 100 : undefined,
          })
          .then((res) => {
            const localItem = watchHistoryService.getByVideoId(params.videoId);
            const effDur = duration > 1 ? duration : totalDurationSeconds;
            const likelyCompleted =
              (localItem?.watchCoveragePercent ?? 0) >= 88 ||
              (effDur > 0 && end >= effDur * 0.88);
            syncCompletionFromHeartbeat(res, likelyCompleted);
            if (res && res.srsAdjustedItemsCount > 0) {
              const adjustedWords = (res.srsAdjustedItems || [])
                .slice(0, 3)
                .map((item) => item.expression)
                .filter(Boolean)
                .join(", ");
              const extraCount =
                res.srsAdjustedItemsCount > 3 ? ` (+${res.srsAdjustedItemsCount - 3} từ)` : "";
              toast.success(
                adjustedWords
                  ? `🎧 Đã tự động củng cố & dời lịch ôn SRS cho ${adjustedWords}${extraCount} do bạn vừa nghe lặp lại trong video!`
                  : `🎧 Đã tự động củng cố & dời lịch ôn SRS cho ${res.srsAdjustedItemsCount} từ vựng vừa nghe lặp lại trong video!`,
                { duration: 5000 }
              );
            }
          })
          .catch(() => {
            // Silent fallback to localStorage when offline/unauthenticated
          });
      } else if (deltaSeconds >= 0.1) {
        // Under 1.5s dwell threshold: only update resume position on backend, no range scan
        videoTrackingApi
          .recordWatchHeartbeat(params.videoId, {
            currentPositionSeconds: Math.round(end * 100) / 100,
            watchedRange: null,
            playbackRate,
          })
          .catch(() => {});
      }

      playbackSegmentStartRef.current = end;
    }
  }, [realVideo, video.thumbnail, activeSubtitles, params.videoId, duration, totalDurationSeconds, syncCompletionFromHeartbeat]);

  useEffect(() => {
    if (!isPlaying) {
      flushPlaybackSegment();
      playbackSegmentStartRef.current = null;
      lastPlaybackTimeRef.current = null;
    }
  }, [isPlaying, flushPlaybackSegment]);

  useEffect(() => {
    return () => {
      flushPlaybackSegment();
    };
  }, [flushPlaybackSegment]);

  const resolveSubtitleAtTime = useCallback(
    (subtitles: SubtitleItem[], sec: number): SubtitleItem | undefined => {
      if (!subtitles.length) return undefined;
      const exact = subtitles.find((sub) => {
        const start = sub.timeInSeconds;
        const end = sub.timeInSeconds + (sub.durationInSeconds || 5);
        return sec >= start && sec < end;
      });
      if (exact) return exact;

      // Khi người dùng kéo thanh tua rơi vào khoảng lặng giữa hai câu, chọn câu gần nhất ngay trước mốc hiện tại
      let latestPreceding: SubtitleItem | undefined;
      for (const sub of subtitles) {
        if (sub.timeInSeconds <= sec) {
          latestPreceding = sub;
        } else {
          break;
        }
      }
      return latestPreceding || subtitles[0];
    },
    []
  );

  // Auto-sync subtitle with playback time & Record continuous playback intervals
  const handleTimeUpdate = useCallback((currSec: number, durSec: number) => {
    setCurrentTime(currSec);
    if (durSec && durSec > 0) {
      setDuration(durSec);
    }

    // Ghi nhận khoảng thời gian phát liên tục thực tế (không tính tua nhảy cóc)
    if (isPlaying) {
      if (playbackSegmentStartRef.current === null) {
        if (currSec <= 1.5) {
          playbackSegmentStartRef.current = 0;
        } else if (
          lastFlushedEndRef.current !== null &&
          currSec >= lastFlushedEndRef.current &&
          currSec - lastFlushedEndRef.current <= 1.0
        ) {
          playbackSegmentStartRef.current = lastFlushedEndRef.current;
        } else {
          playbackSegmentStartRef.current = currSec;
        }
        lastPlaybackTimeRef.current = currSec;
      } else if (lastPlaybackTimeRef.current !== null) {
        const diff = currSec - lastPlaybackTimeRef.current;
        const currentRate = videoRef.current?.playbackRate || playbackRateRef.current || 1.0;
        const maxNormalStep = Math.max(3.5, currentRate * 2.5);
        if (diff >= 0 && diff < maxNormalStep) {
          lastPlaybackTimeRef.current = currSec;
          if (currSec - playbackSegmentStartRef.current >= 2.0) {
            flushPlaybackSegment();
          }
        } else {
          // Người dùng tua nhảy cóc (Seek Jump) -> Chốt dải cũ, mở dải mới tại currSec
          flushPlaybackSegment();
          playbackSegmentStartRef.current = currSec;
          lastPlaybackTimeRef.current = currSec;
        }
      }
    }

    // Automatically highlight active subtitle as playback proceeds or after seeking
    const matching = resolveSubtitleAtTime(activeSubtitles, currSec);
    if (matching && matching.id !== activeSubtitleId) {
      setActiveSubtitleId(matching.id);
    }
  }, [activeSubtitles, activeSubtitleId, isPlaying, flushPlaybackSegment, resolveSubtitleAtTime]);

  const handleSeekSubtitle = (timeInSeconds: number, subtitleId: string) => {
    setActiveSubtitleId(subtitleId);
    setSelectedToken(null);
    setCurrentTime(timeInSeconds);
    if (playerControllerRef.current) {
      playerControllerRef.current.seekTo(timeInSeconds);
      playerControllerRef.current.play();
      setIsPlaying(true);
    } else if (videoRef.current) {
      videoRef.current.currentTime = timeInSeconds;
      if (videoRef.current.paused) {
        videoRef.current.play().then(() => setIsPlaying(true)).catch(() => { });
      }
    }
  };

  const handleTogglePlay = useCallback(() => {
    if (playerControllerRef.current) {
      if (isPlaying) {
        playerControllerRef.current.pause();
        setIsPlaying(false);
      } else {
        // Nếu video đã chạy đến cuối, đưa về đầu trước khi phát lại.
        // Điều này áp dụng cả khi player không còn phát state `ended` kịp thời.
        const videoDuration = duration || totalDurationSeconds;
        if (videoDuration > 0 && currentTime >= videoDuration - 0.25) {
          const controller = playerControllerRef.current;
          controller.seekTo(0);
          setCurrentTime(0);
          // Cho YouTube một nhịp nhận seek trước khi phát lại, tránh event
          // ENDED/PAUSED cũ ghi đè và giữ player ở cuối video.
          window.setTimeout(() => controller.play(), 50);
        } else {
          playerControllerRef.current.play();
        }
        setIsPlaying(true);
      }
      return;
    }

    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().then(() => setIsPlaying(true)).catch(() => { });
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      setIsPlaying((prev) => !prev);
    }
  }, [currentTime, duration, isPlaying, totalDurationSeconds]);

  const captureYouTubeTabFrame = useCallback(async (): Promise<{
    dataUrl: string | null;
    reason?: "unsupported" | "cancelled" | "error";
  }> => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getDisplayMedia
    ) {
      return { dataUrl: null, reason: "unsupported" };
    }

    const playerEl = playerContainerRef.current;
    playerEl?.scrollIntoView({ block: "nearest" });

    if (playerControllerRef.current) {
      playerControllerRef.current.pause();
      setIsPlaying(false);
    }
    setIsCapturingYouTubeFrame(true);

    let stream: MediaStream | null = null;
    const captureVideo = document.createElement("video");
    captureVideo.muted = true;
    captureVideo.playsInline = true;

    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "browser" },
        audio: false,
        preferCurrentTab: true,
      } as unknown as DisplayMediaStreamOptions);

      await new Promise<void>((resolve, reject) => {
        const timeoutId = window.setTimeout(
          () => reject(new Error("Hết thời gian chờ luồng chụp màn hình.")),
          8000
        );
        captureVideo.onloadeddata = () => {
          window.clearTimeout(timeoutId);
          resolve();
        };
        captureVideo.onerror = () => {
          window.clearTimeout(timeoutId);
          reject(new Error("Không thể đọc khung hình từ luồng chia sẻ."));
        };
        captureVideo.srcObject = stream;
      });

      await captureVideo.play().catch(() => {});
      await new Promise<void>((resolve) =>
        window.setTimeout(() => requestAnimationFrame(() => resolve()), 120)
      );

      const vw = captureVideo.videoWidth;
      const vh = captureVideo.videoHeight;
      if (!vw || !vh) {
        return { dataUrl: null, reason: "error" };
      }

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return { dataUrl: null, reason: "error" };
      }

      const track = stream.getVideoTracks()[0];
      const settings = track?.getSettings?.() as
        | { displaySurface?: string }
        | undefined;
      const isBrowserTabSurface =
        !settings?.displaySurface || settings.displaySurface === "browser";

      if (playerEl && isBrowserTabSurface) {
        const rect = playerEl.getBoundingClientRect();
        if (
          rect.width > 50 &&
          rect.height > 50 &&
          rect.bottom > 0 &&
          rect.right > 0
        ) {
          const scaleX = vw / (window.innerWidth || vw);
          const scaleY = vh / (window.innerHeight || vh);
          const sx = Math.max(
            0,
            Math.min(vw - 1, Math.round(rect.left * scaleX))
          );
          const sy = Math.max(
            0,
            Math.min(vh - 1, Math.round(rect.top * scaleY))
          );
          const sw = Math.max(
            1,
            Math.min(vw - sx, Math.round(rect.width * scaleX))
          );
          const sh = Math.max(
            1,
            Math.min(vh - sy, Math.round(rect.height * scaleY))
          );

          canvas.width = sw;
          canvas.height = sh;
          ctx.drawImage(captureVideo, sx, sy, sw, sh, 0, 0, sw, sh);
        } else {
          canvas.width = vw;
          canvas.height = vh;
          ctx.drawImage(captureVideo, 0, 0, vw, vh);
        }
      } else {
        canvas.width = vw;
        canvas.height = vh;
        ctx.drawImage(captureVideo, 0, 0, vw, vh);
      }

      return { dataUrl: canvas.toDataURL("image/jpeg", 0.92) };
    } catch (err) {
      const errName = (err as { name?: string })?.name;
      if (errName === "NotAllowedError" || errName === "AbortError") {
        return { dataUrl: null, reason: "cancelled" };
      }
      return { dataUrl: null, reason: "error" };
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
      captureVideo.srcObject = null;
      setIsCapturingYouTubeFrame(false);
    }
  }, []);

  const handleCaptureYouTubeHdFrame = useCallback(async (): Promise<
    string | null
  > => {
    const res = await captureYouTubeTabFrame();
    if (!res.dataUrl) {
      if (res.reason === "cancelled") {
        toast.error(
          "Vui lòng chọn chia sẻ tab hiện tại để chụp khung hình nét HD."
        );
      } else if (res.reason === "unsupported") {
        toast.error(
          "Trình duyệt không hỗ trợ chụp khung hình trực tiếp từ tab."
        );
      } else {
        toast.error("Không thể chụp khung hình HD từ video YouTube.");
      }
    }
    return res.dataUrl;
  }, [captureYouTubeTabFrame]);

  // Capture current video frame for AI assistant image cropper (never manual file upload)
  const handleCaptureVideoFrame = useCallback(async (): Promise<{
    dataUrl: string;
    timestampSeconds: number;
    canUpgradeHd?: boolean;
  } | null> => {
    const drawToDataUrl = (el: HTMLVideoElement): string => {
      const canvas = document.createElement("canvas");
      canvas.width = el.videoWidth;
      canvas.height = el.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Trình duyệt không hỗ trợ tạo khung hình canvas.");
      }
      ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", 0.92);
    };

    const captureFromOffscreenVideo = (
      sourceUrl: string,
      captureTime: number
    ): Promise<string> => {
      return new Promise<string>((resolve, reject) => {
        const tempVideo = document.createElement("video");
        tempVideo.crossOrigin = "anonymous";
        tempVideo.muted = true;
        tempVideo.playsInline = true;
        tempVideo.preload = "auto";

        let settled = false;
        const cleanup = () => {
          tempVideo.removeAttribute("src");
          tempVideo.load();
        };
        const fail = (err: Error) => {
          if (!settled) {
            settled = true;
            cleanup();
            reject(err);
          }
        };

        const timeoutId = window.setTimeout(
          () => fail(new Error("Hết thời gian chờ khung hình video.")),
          10000
        );

        tempVideo.onloadeddata = () => {
          try {
            tempVideo.currentTime = captureTime;
          } catch (seekErr) {
            window.clearTimeout(timeoutId);
            fail(seekErr as Error);
          }
        };

        tempVideo.onseeked = () => {
          window.clearTimeout(timeoutId);
          try {
            const url = drawToDataUrl(tempVideo);
            if (!settled) {
              settled = true;
              cleanup();
              resolve(url);
            }
          } catch (drawErr) {
            fail(drawErr as Error);
          }
        };

        tempVideo.onerror = () => {
          window.clearTimeout(timeoutId);
          fail(new Error("Nguồn video chưa bật CORS để cắt ảnh."));
        };

        tempVideo.src = sourceUrl;
      });
    };

    const ytId = extractYouTubeVideoId(resolvedVideoUrl);
    if (ytId) {
      const captureTime = currentTime || 0;
      if (playerControllerRef.current) {
        playerControllerRef.current.pause();
        setIsPlaying(false);
      }

      // 1. Nếu backend có lưu bản video S3 kèm theo trong mediaAssets -> chụp HD trực tiếp
      if (resolvedMediaVideoUrl && !extractYouTubeVideoId(resolvedMediaVideoUrl)) {
        try {
          const dataUrl = await captureFromOffscreenVideo(
            resolvedMediaVideoUrl,
            captureTime
          );
          return { dataUrl, timestampSeconds: captureTime };
        } catch {
          // Tiếp tục sang storyboard YouTube
        }
      }

      // 2. Lấy đúng khung hình tại mốc thời gian qua YouTube Storyboard (không hiện popup trình duyệt)
      try {
        const res = await fetch(
          `/api/youtube/frame?videoId=${encodeURIComponent(ytId)}&t=${encodeURIComponent(String(captureTime))}&duration=${encodeURIComponent(String(effectiveDuration || 0))}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const payload = (await res.json()) as {
            source?: string;
            spriteDataUrl?: string;
            col?: number;
            row?: number;
            cellWidth?: number;
            cellHeight?: number;
            timestampSeconds?: number;
          };
          if (
            payload.source === "storyboard" &&
            payload.spriteDataUrl &&
            typeof payload.col === "number" &&
            typeof payload.row === "number" &&
            payload.cellWidth &&
            payload.cellHeight
          ) {
            const slicedUrl = await sliceYouTubeStoryboardFrame({
              spriteDataUrl: payload.spriteDataUrl,
              col: payload.col,
              row: payload.row,
              cellWidth: payload.cellWidth,
              cellHeight: payload.cellHeight,
            });
            if (slicedUrl) {
              return {
                dataUrl: slicedUrl,
                timestampSeconds: captureTime,
                canUpgradeHd: true,
              };
            }
          }
        }
      } catch {
        // Fallback sang chụp trực tiếp từ tab trình duyệt
      }

      // 3. Fallback: Chụp trực tiếp khung hình YouTube từ tab hiện tại (HD)
      const tabCapture = await captureYouTubeTabFrame();
      if (tabCapture.dataUrl) {
        return { dataUrl: tabCapture.dataUrl, timestampSeconds: captureTime };
      }

      if (tabCapture.reason === "cancelled") {
        toast.error(
          "Vui lòng chọn chia sẻ tab hiện tại để chụp ảnh từ video YouTube."
        );
      } else {
        toast.error(
          "Không thể trích xuất khung hình từ video YouTube này lúc này."
        );
      }
      return null;
    }

    const videoEl = videoRef.current;
    const sourceUrl = videoEl?.currentSrc || resolvedVideoUrl;

    if (!videoEl || !sourceUrl) {
      toast.error("Video chưa sẵn sàng để cắt ảnh.");
      return null;
    }

    if (videoEl.readyState < 2 || !videoEl.videoWidth || !videoEl.videoHeight) {
      toast.error("Vui lòng đợi video tải khung hình trước khi cắt ảnh.");
      return null;
    }

    if (!videoEl.paused) {
      videoEl.pause();
      setIsPlaying(false);
    }

    const captureTime = videoEl.currentTime || currentTime || 0;

    try {
      const dataUrl = drawToDataUrl(videoEl);
      return { dataUrl, timestampSeconds: captureTime };
    } catch {
      // Fallback using offscreen crossOrigin="anonymous" video element to avoid tainting canvas
      try {
        const dataUrl = await captureFromOffscreenVideo(sourceUrl, captureTime);
        return { dataUrl, timestampSeconds: captureTime };
      } catch {
        toast.error(
          "Không thể cắt ảnh trực tiếp từ nguồn video này do hạn chế CORS của máy chủ lưu trữ."
        );
        return null;
      }
    }
  }, [
    resolvedVideoUrl,
    resolvedMediaVideoUrl,
    currentTime,
    effectiveDuration,
    captureYouTubeTabFrame,
  ]);

  // Keyboard shortcuts for immersive shadowing practice
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;

      if (e.code === "Space") {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        setIsCinematic((prev) => !prev);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const currentIndex = activeSubtitles.findIndex(
          (s) => s.id === activeSubtitleId
        );
        if (currentIndex < activeSubtitles.length - 1) {
          const nextSub = activeSubtitles[currentIndex + 1];
          handleSeekSubtitle(nextSub.timeInSeconds, nextSub.id);
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const currentIndex = activeSubtitles.findIndex(
          (s) => s.id === activeSubtitleId
        );
        if (currentIndex > 0) {
          const prevSub = activeSubtitles[currentIndex - 1];
          handleSeekSubtitle(prevSub.timeInSeconds, prevSub.id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeSubtitles, activeSubtitleId, handleTogglePlay]);

  if (isLoading) {
    return (
      <div className="relative w-full h-screen overflow-hidden flex flex-col p-3 sm:p-4 bg-[#f8fafc] dark:bg-[#0b131b] text-[#0f172a] dark:text-slate-100 select-none">
        <div className="w-full max-w-7xl xl:max-w-[1680px] 2xl:max-w-[1840px] mx-auto flex flex-col h-full min-h-0">
          {/* Top Row Skeleton (Breadcrumb) */}
          <div className="flex items-center gap-2.5 mb-2.5 pb-2 border-b border-slate-200 dark:border-slate-800 flex-shrink-0 animate-pulse">
            <div className="h-4 w-72 sm:w-96 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          </div>

          {/* 12-Column Split Layout Skeleton (8:4 Ratio) */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 min-h-0 relative items-start h-full">
            {/* Left Column Skeleton (8 cols) */}
            <div className="lg:col-span-8 flex flex-col min-w-0 h-full overflow-hidden animate-pulse">
              {/* Info Card Skeleton */}
              <div className="w-full h-12 rounded-2xl bg-slate-200 dark:bg-slate-800 mb-2.5 shrink-0" />
              {/* 16:9 Video Box Skeleton */}
              <div className="w-full aspect-video rounded-2xl bg-slate-200 dark:bg-slate-800 shadow-sm relative overflow-hidden shrink-0" />

              {/* Subtitle Card Skeleton */}
              <div className="flex-1 flex flex-col items-center mt-3 gap-2.5 w-full max-w-4xl mx-auto px-2">
                <div className="w-80 sm:w-96 h-14 rounded-2xl bg-slate-200" />
                <div className="w-64 h-4 rounded bg-slate-200 mt-1" />
              </div>
            </div>

            {/* Right Column Skeleton (4 cols) */}
            <aside className="w-full lg:col-span-4 flex-shrink-0 flex flex-col bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm h-full animate-pulse">
              {/* Tab Header Skeleton */}
              <div className="flex border-b border-gray-200 bg-gray-50 h-10">
                <div className="flex-1 border-r border-gray-200/60 bg-gray-100" />
                <div className="flex-1 border-r border-gray-200/60" />
                <div className="flex-1" />
              </div>

              {/* Subtitle Items Skeleton */}
              <div className="p-3 space-y-3 flex-1 overflow-hidden">
                {[1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="p-2.5 rounded-lg border border-slate-100 space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="w-12 h-3 bg-slate-200 rounded" />
                      <div className="w-14 h-4 bg-slate-200 rounded" />
                    </div>
                    <div className="w-3/4 h-4 bg-slate-200 rounded" />
                    <div className="w-1/2 h-3 bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden flex flex-col p-3 sm:p-4 bg-[#f8fafc] dark:bg-[#0b131b] text-[#0f172a] dark:text-slate-100 select-none">
      <div
        className={cn(
          "w-full mx-auto flex flex-col h-full min-h-0 transition-all duration-300",
          isCinematic
            ? "max-w-5xl xl:max-w-6xl 2xl:max-w-7xl px-2 sm:px-4"
            : "max-w-7xl xl:max-w-[1680px] 2xl:max-w-[1840px]"
        )}
      >
        {/* 1. Top Row: Breadcrumb Navigation (Thiết kế đồng bộ chuẩn Curator) */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-2 mb-2.5 border-b border-slate-200 dark:border-slate-800 flex-shrink-0 z-10">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap py-1"
          >
            <Link
              href="/video_library"
              className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0 font-medium"
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>Kho video</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

            <Link
              href="/video_library"
              className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0 font-medium"
            >
              {isCurated ? "Video Tuyển chọn" : "Video của tôi"}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

            {seriesName && (
              <>
                <Link
                  href="/video_library"
                  className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0 font-medium"
                  title={`Chuỗi bài học: ${seriesName}`}
                >
                  {seriesName}
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </>
            )}

            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px] sm:max-w-md shrink-0">
              {video.title}
            </span>

            {/* Badge trạng thái chuẩn Curator dạng capsule đặt ngay trên cùng hàng breadcrumb */}
            {isCurated ? (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/50 flex items-center gap-1 shrink-0 ml-1.5">
                <CheckCircle2 className="w-3 h-3 text-[#5B8267] dark:text-[#a3c4ad]" />
                <span>Tuyển chọn</span>
              </span>
            ) : (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 flex items-center gap-1 shrink-0 ml-1.5">
                <User className="w-3 h-3" />
                <span>Video của tôi</span>
              </span>
            )}
          </nav>
        </div>

        {/* 2. Split Layout: Video Player & Subtitles vs Contextual Learning Panel */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 min-h-0 relative items-start h-full">
          {/* Left Section: Video Player + Below-Player Furigana Subtitles + Recommendations */}
          <div
            className={cn(
              "flex flex-col min-w-0 transition-all duration-300 relative h-full overflow-y-auto pr-1 pb-6 scrollbar-thin",
              isCinematic
                ? "lg:col-span-12 w-full max-w-4xl xl:max-w-5xl mx-auto z-50 items-center"
                : "lg:col-span-8 z-10"
            )}
          >
            {/* 1. Video Information Card (Hiển thị tựa đề video, thể loại, series) */}
            {!isCinematic && resumePromptSecond !== null && (
              <div className="rounded-2xl bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/30 px-3.5 py-2.5 mb-2.5 shrink-0 flex items-center justify-between gap-3 flex-wrap text-xs">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-medium">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#5B8267] animate-pulse" />
                  <span>
                    Bạn đã xem video này tới mốc{" "}
                    <strong className="font-mono text-[#5B8267] dark:text-[#7ba989]">
                      {formatTime(resumePromptSecond)}
                    </strong>
                    {resumeCoveragePercent > 0 ? ` (${resumeCoveragePercent}% thời lượng)` : ""}.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const targetSec = resumePromptSecond;
                      setResumePromptSecond(null);
                      setCurrentTime(targetSec);
                      if (playerControllerRef.current) {
                        playerControllerRef.current.seekTo(targetSec);
                        playerControllerRef.current.play();
                        setIsPlaying(true);
                      } else if (videoRef.current) {
                        videoRef.current.currentTime = targetSec;
                        videoRef.current
                          .play()
                          .then(() => setIsPlaying(true))
                          .catch(() => {});
                      }
                    }}
                    className="px-3 py-1 rounded-lg bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold transition-colors cursor-pointer"
                  >
                    Tiếp tục xem ({formatTime(resumePromptSecond)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setResumePromptSecond(null)}
                    className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-800 hover:bg-white text-slate-600 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    Xem từ đầu
                  </button>
                </div>
              </div>
            )}

            {!isCinematic && (
              <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800/80 shadow-xs p-3 sm:p-3.5 mb-2.5 shrink-0">
                <div className="flex items-center justify-between gap-2.5 flex-wrap text-xs sm:text-sm">
                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap min-w-0">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white min-w-0">
                      <Film className="w-4 h-4 text-[#5B8267] shrink-0" />
                      <span className="truncate max-w-[240px] sm:max-w-md">{video.title}</span>
                    </span>

                    <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

                    <span className="px-2 py-0.5 rounded-md font-semibold text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center gap-1">
                      <Tag className="w-3 h-3 text-[#5B8267]" />
                      {categoryName}
                    </span>

                    {seriesName?.trim() && (
                      <>
                        <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
                        <Link
                          href="/my-series"
                          className="px-2 py-0.5 rounded-md font-semibold text-xs bg-slate-100 dark:bg-slate-800 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/10 border border-slate-200/80 dark:border-slate-700 flex items-center gap-1 transition-colors"
                          title="Xem chuỗi bài học này"
                        >
                          <Layers className="w-3 h-3 text-[#5B8267] shrink-0" />
                          <span className="hover:underline">{seriesName}</span>
                        </Link>
                      </>
                    )}
                  </div>

                  {/* Badge Tuyển chọn (Chỉ hiển thị khi là video Curator Tuyển Chọn) */}
                  {isCurated && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/50 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-[#5B8267] dark:text-[#a3c4ad]" />
                      <span>Nội dung Tuyển chọn (Curated)</span>
                    </span>
                  )}
                  {isVideoCompleted && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/12 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1 shrink-0 animate-in zoom-in-95 fade-in duration-300">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      <span>Đã xem xong</span>
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* 16:9 Video Container with Real Playback */}
            <div ref={playerContainerRef} className="w-full">
              <VideoPlayer
                videoUrl={resolvedVideoUrl}
                title={video.title}
                thumbnail={video.thumbnail}
                currentTimeStr={formatTime(currentTime)}
                durationStr={formatTime(duration || totalDurationSeconds)}
                currentTime={currentTime}
                duration={duration || totalDurationSeconds}
                initialSeekTime={initialSeekTime}
                isPlaying={isPlaying}
                onTogglePlay={handleTogglePlay}
                onTimeUpdate={handleTimeUpdate}
                onEnded={() => {
                  const effectiveDuration = duration || totalDurationSeconds;
                  const capturedStart =
                    playbackSegmentStartRef.current ??
                    lastPlaybackTimeRef.current ??
                    Math.max(0, effectiveDuration - 2);
                  setIsPlaying(false);
                  setHasReachedVideoEnd(true);
                  if (params.videoId && effectiveDuration > 1) {
                    const start = Math.min(capturedStart, effectiveDuration);
                    const end = Math.round(effectiveDuration * 100) / 100;
                    videoTrackingApi
                      .recordWatchHeartbeat(params.videoId, {
                        currentPositionSeconds: end,
                        watchedRange:
                          end > start
                            ? {
                                startSeconds: Math.round(start * 100) / 100,
                                endSeconds: end,
                              }
                            : null,
                        playbackRate: videoRef.current?.playbackRate || playbackRateRef.current || 1,
                        videoDurationSeconds: end,
                      })
                      .then((res) => {
                        syncCompletionFromHeartbeat(res, true);
                      })
                      .catch(() => {});
                  }
                  playbackSegmentStartRef.current = null;
                  lastPlaybackTimeRef.current = null;
                }}
                onSeek={(seconds) => {
                  setCurrentTime(seconds);
                  const matchedSub = resolveSubtitleAtTime(activeSubtitles, seconds);
                  if (matchedSub && matchedSub.id !== activeSubtitleId) {
                    setActiveSubtitleId(matchedSub.id);
                  }
                }}
                onPlayStateChange={setIsPlaying}
                onPlaybackRateChange={(rate) => {
                  playbackRateRef.current = rate;
                }}
                isCinematic={isCinematic}
                onToggleCinematic={() => setIsCinematic((prev) => !prev)}
                videoRef={videoRef}
                playerControllerRef={playerControllerRef}
                showTranslation={showTranslation}
                onToggleTranslation={() => setShowTranslation((prev) => !prev)}
                hideOverlayChrome={isCapturingYouTubeFrame}
              />
            </div>

            {/* Interactive Furigana Subtitle Area Below Player (Căn giữa trực quan) */}
            <div className="w-full flex justify-center">
              <SubtitleDisplay
                currentSubtitle={currentSubtitle}
                isCinematic={isCinematic}
                selectedTokenId={selectedToken?.id}
                showTranslation={showTranslation}
                onSelectToken={(token) => {
                  setSelectedToken(token);
                  setActiveTab("notes"); // Tự động chuyển thẳng sang tab GIẢI THÍCH & GHI CHÚ
                }}
                onViewLearningUnitDetail={(segmentId, learningUnitId) => {
                  setViewingLearningUnit({ segmentId, learningUnitId });
                }}
              />
            </div>

            {/* Mô tả chi tiết video (hiển thị ngay dưới phụ đề khi có nội dung) */}
            {!isCinematic && (
              <VideoDescriptionCard
                description={video.description}
                className="mt-2"
              />
            )}

            {/* Đề xuất video cùng chuỗi bài học & theo năng lực (Case 3) khi xem đến 90% */}
            <div ref={recommendationContainerRef} className="w-full">
              <BelowSubtitleRecommendations
                seriesName={realVideo?.series?.name || realVideo?.series?.japaneseName}
                seriesId={realVideo?.series?.id || realVideo?.series?.slug}
                categoryName={realVideo?.contentCategory?.name}
                currentVideoId={params.videoId}
                seriesVideos={seriesVideos}
                recommendedItems={krashenRecommendations}
                recommendationStrategy={recommendationStrategy}
                isRecommendationsLoading={isRecLoading}
                recommendationsError={recError}
                onRetryRecommendations={() => setRecRetryNonce((n) => n + 1)}
                isVisible={isRecommendationVisible}
                isDismissed={isRecommendationDismissed}
                onDismiss={() => setIsRecommendationDismissed(true)}
                onReopen={() => setIsRecommendationDismissed(false)}
              />
            </div>
          </div>

          {/* Right Section: Contextual Learning Panel (Ẩn khi bật chế độ rạp chiếu phim Cinematic) */}
          <ContextualPanel
            videoId={params.videoId}
            isCurated={isCurated}
            isReportDisabled={isVideoReportDisabled}
            reportDisabledReason="Video cá nhân đã quá 24 giờ kể từ lần cập nhật gần nhất, không thể báo cáo"
            subtitles={activeSubtitles}
            activeSubtitleId={activeSubtitleId}
            currentTime={currentTime}
            onSeekSubtitle={handleSeekSubtitle}
            selectedToken={selectedToken}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onSelectToken={(token) => {
              setSelectedToken(token);
              setActiveTab("notes");
            }}
            onViewLearningUnitDetail={(segmentId, learningUnitId) => {
              setViewingLearningUnit({ segmentId, learningUnitId });
            }}
            savedItemsSyncKey={savedItemsSyncKey}
            onCaptureVideoFrame={handleCaptureVideoFrame}
            onCaptureHdVideoFrame={handleCaptureYouTubeHdFrame}
            className={cn(isCinematic ? "hidden" : "lg:col-span-4")}
          />
        </div>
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

      {/* 4. Pop-up Chi tiết Đơn vị Học tập (Learning Unit Modal) - Trang riêng của Learner không có fallback data */}
      {viewingLearningUnit && (() => {
        const matchedSub = transcriptSubtitles.find((s) => s.id === viewingLearningUnit.segmentId);
        const timeSec = matchedSub?.timeInSeconds ?? currentTime;
        const hrs = Math.floor(timeSec / 3600);
        const mins = Math.floor((timeSec % 3600) / 60);
        const secs = Math.floor(timeSec % 60);
        const timestampStr = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

        return (
          <LearnerLearningUnitModal
            isOpen={!!viewingLearningUnit}
            onClose={() => setViewingLearningUnit(null)}
            videoId={params.videoId}
            isCurated={isCurated}
            isReportDisabled={isVideoReportDisabled}
            reportDisabledReason="Video cá nhân đã quá 24 giờ kể từ lần cập nhật gần nhất, không thể báo cáo"
            segmentId={viewingLearningUnit.segmentId}
            learningUnitId={viewingLearningUnit.learningUnitId}
            sentenceJp={matchedSub?.japanese}
            subtitleVn={matchedSub?.vietnamese}
            speaker={matchedSub?.speaker}
            onSavedStateChange={() => setSavedItemsSyncKey((prev) => prev + 1)}
            timestampStr={timestampStr}
          />
        );
      })()}

      <Toaster position="top-center" containerStyle={{ zIndex: 999999 }} />
      <VideoCompletionCelebration triggerKey={celebrationTriggerKey} />
    </div>
  );
}
