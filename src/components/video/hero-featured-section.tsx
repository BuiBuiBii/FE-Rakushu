"use client";

import React, { useState, useEffect, useRef, useMemo, useId } from "react";
import Link from "next/link";
import { Play, Sparkles, CheckCircle2, Volume2, VolumeX } from "lucide-react";
import { HeroVideoData, VideoItem } from "@/types/discovery";
import { VideoCard, VideoCardSkeleton } from "@/components/video/video-card";
import {
  fetchLearnerTranscript,
  mapLearnerTranscriptToSubtitleItems,
} from "@/services/learner-transcript-service";
import { videoApi } from "@/api";
import { getYouTubeVideoId } from "@/components/watch/video-player";
import { SubtitleItem } from "@/types/watch";
import { cn } from "@/lib/utils";

interface HeroFeaturedSectionProps {
  heroVideo?: HeroVideoData;
  recommendedVideos?: VideoItem[];
  recommendedTitle?: string;
  isLoading?: boolean;
  part?: "all" | "hero" | "recommended";
}

export function HeroFeaturedSectionSkeleton({
  part = "all",
}: {
  part?: "all" | "hero" | "recommended";
}) {
  return (
    <div className="w-full space-y-4 animate-pulse">
      {/* 1. Big Top Video Card Skeleton */}
      {(part === "all" || part === "hero") && (
        <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col justify-between gap-5">
          <div className="relative w-full aspect-[16/9.5] min-h-[320px] sm:min-h-[380px] lg:min-h-[420px] xl:min-h-[460px] rounded-2xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
            <div className="space-y-2 flex-1">
              <div className="h-6 w-52 bg-slate-200 dark:bg-slate-800 rounded-lg" />
              <div className="h-3.5 w-full max-w-md bg-slate-100 dark:bg-slate-800/60 rounded" />
            </div>
            <div className="flex flex-col gap-2 shrink-0 sm:w-44">
              <div className="h-10 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="h-10 rounded-full bg-slate-100 dark:bg-slate-800/60" />
            </div>
          </div>
        </div>
      )}

      {/* 2. 3 Video đề xuất Skeleton */}
      {(part === "all" || part === "recommended") && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between px-1">
            <div className="h-4 w-52 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-16 bg-slate-100 dark:bg-slate-800/60 rounded" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <VideoCardSkeleton />
            <VideoCardSkeleton />
            <VideoCardSkeleton />
          </div>
        </div>
      )}
    </div>
  );
}

export function HeroFeaturedSection({
  heroVideo,
  recommendedVideos = [],
  recommendedTitle,
  isLoading,
  part = "all",
}: HeroFeaturedSectionProps) {
  // 1. Quản lý trạng thái phát video nền & transcript
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const ytWidgetId = useId();
  const isMutedRef = useRef<boolean>(true);
  const isStoppedRef = useRef<boolean>(false);
  const [playableUrl, setPlayableUrl] = useState<string>("");
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>([]);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isStopped, setIsStopped] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [hasVideoLoaded, setHasVideoLoaded] = useState<boolean>(false);
  const [origin, setOrigin] = useState<string>("");
  const [showAllRecommended, setShowAllRecommended] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  // 2. Tải transcript thực tế và videoUrl của Hero Video
  useEffect(() => {
    if (!heroVideo?.id) {
      setSubtitles([]);
      setPlayableUrl("");
      setCurrentTime(0);
      setIsStopped(false);
      return;
    }

    let isMounted = true;
    setCurrentTime(0);
    setIsStopped(false);
    setIsMuted(true);
    setHasVideoLoaded(false);

    // Tải danh sách phân đoạn transcript học tập thực tế từ API
    fetchLearnerTranscript(heroVideo.id)
      .then((res) => {
        if (!isMounted) return;
        if (res && Array.isArray(res.items) && res.items.length > 0) {
          const mapped = mapLearnerTranscriptToSubtitleItems(res.items);
          setSubtitles(mapped);
        } else {
          setSubtitles([]);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch hero video transcript:", err);
        if (isMounted) setSubtitles([]);
      });

    // Lấy playable video URL nếu chưa có sẵn
    if (heroVideo.videoUrl) {
      setPlayableUrl(heroVideo.videoUrl);
    } else {
      videoApi
        .getVideoById(heroVideo.id)
        .then((item) => {
          if (!isMounted || !item) return;
          const videoAsset = item.mediaAssets?.find(
            (a: any) =>
              a.mediaType?.toLowerCase() === "video" ||
              a.contentType?.toLowerCase().startsWith("video/")
          );
          let url = item.sourceUrl || "";
          if (!url && videoAsset?.storageKey) {
            const raw = videoAsset.storageKey;
            if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("blob:")) {
              url = raw;
            } else {
              const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
              url = `${baseUrl}/${raw.replace(/^\/+/, "")}`;
            }
          }
          if (url && isMounted) {
            setPlayableUrl(url);
          }
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
    };
  }, [heroVideo?.id, heroVideo?.videoUrl]);

  // 3. Quy tắc dừng phát giới thiệu:
  // - Nếu video có dưới hoặc bằng 5 transcript segment: chạy tới segment thứ 5 (hoặc hết) là dừng.
  // - Nếu video có trên 5 transcript segment: chạy tới segment thứ 10 là dừng.
  const activeSubtitles = useMemo(() => {
    if (!subtitles || subtitles.length === 0) return [];
    const totalCount = subtitles.length;
    const maxLimit = totalCount <= 5 ? totalCount : 10;
    return subtitles.slice(0, maxLimit);
  }, [subtitles]);

  const stopTimeSeconds = useMemo(() => {
    if (activeSubtitles.length === 0) return 0;
    const lastSeg = activeSubtitles[activeSubtitles.length - 1];
    return lastSeg.timeInSeconds + (lastSeg.durationInSeconds ?? 0);
  }, [activeSubtitles]);

  // 4. Phát hiện transcript segment hiện tại theo mốc thời gian
  const currentSubtitle = useMemo(() => {
    if (activeSubtitles.length === 0) return null;
    const matched = activeSubtitles.find(
      (s) => currentTime >= s.timeInSeconds && currentTime < s.timeInSeconds + (s.durationInSeconds ?? 0)
    );
    if (matched) return matched;
    // Fallback: segment gần nhất đã chạy qua
    for (let i = activeSubtitles.length - 1; i >= 0; i--) {
      if (currentTime >= activeSubtitles[i].timeInSeconds) {
        return activeSubtitles[i];
      }
    }
    return activeSubtitles[0];
  }, [activeSubtitles, currentTime]);

  const currentSegmentIndex = useMemo(() => {
    if (!currentSubtitle || activeSubtitles.length === 0) return 1;
    const idx = activeSubtitles.findIndex((s) => s.id === currentSubtitle.id);
    return idx >= 0 ? idx + 1 : 1;
  }, [currentSubtitle, activeSubtitles]);

  // Timer giả lập tiến độ cho YouTube iframe hoặc fallback khi không có thẻ video
  const youtubeId = getYouTubeVideoId(playableUrl);

  isMutedRef.current = isMuted;
  isStoppedRef.current = isStopped;

  const ytEmbedUrl = useMemo(() => {
    if (!youtubeId) return "";
    const params = new URLSearchParams({
      autoplay: "1",
      mute: "1",
      controls: "0",
      disablekb: "1",
      fs: "0",
      loop: "0",
      modestbranding: "1",
      playsinline: "1",
      rel: "0",
      enablejsapi: "1",
      widgetid: ytWidgetId,
    });
    if (origin) params.set("origin", origin);
    return `https://www.youtube-nocookie.com/embed/${youtubeId}?${params.toString()}`;
  }, [youtubeId, origin, ytWidgetId]);

  const sendYouTubeListening = () => {
    const win = ytIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({
          event: "listening",
          id: ytWidgetId,
          channel: "widget",
        }),
        "*"
      );
    } catch {
      // Bỏ qua lỗi cross-origin postMessage
    }
  };

  const sendYouTubeCommand = (func: string, args: unknown[] = []) => {
    const win = ytIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({
          event: "command",
          func,
          args,
          id: ytWidgetId,
          channel: "widget",
        }),
        "*"
      );
    } catch {
      // Bỏ qua lỗi cross-origin postMessage nếu iframe chưa sẵn sàng
    }
  };

  useEffect(() => {
    if (isStopped || !youtubeId || stopTimeSeconds <= 0) return;
    const interval = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25;
        if (next >= stopTimeSeconds) {
          setIsStopped(true);
          return stopTimeSeconds;
        }
        return next;
      });
    }, 250);

    return () => clearInterval(interval);
  }, [youtubeId, isStopped, stopTimeSeconds]);

  // Đồng bộ tạm dừng YouTube khi đạt mốc dừng preview
  useEffect(() => {
    if (!youtubeId || !isStopped) return;
    sendYouTubeCommand("mute");
    sendYouTubeCommand("pauseVideo");
  }, [youtubeId, isStopped]);

  // Bật / tắt tiếng video chạy nền
  const handleToggleMute = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (youtubeId) {
      if (!nextMuted) {
        sendYouTubeCommand("setVolume", [100]);
        sendYouTubeCommand("unMute");
        if (!isStopped) {
          sendYouTubeCommand("playVideo");
        }
      } else {
        sendYouTubeCommand("mute");
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    video.muted = nextMuted;
    if (!nextMuted) {
      video.volume = 1;
      if (video.paused && !isStopped) {
        void video.play().catch(() => {});
      }
    }
  };

  // Mốc thời gian phân đoạn vừa xem để mở thẳng vào đúng đoạn đó trên trang /watch
  const heroWatchHref = useMemo(() => {
    if (!heroVideo?.id) return "/upload";
    const segmentStart = currentSubtitle?.timeInSeconds;
    const raw =
      typeof segmentStart === "number" && segmentStart > 0
        ? segmentStart
        : currentTime;
    const resumeSeconds =
      Number.isFinite(raw) && raw > 0 ? Number(raw.toFixed(2)) : 0;
    return resumeSeconds > 0
      ? `/watch/${heroVideo.id}?t=${resumeSeconds}`
      : `/watch/${heroVideo.id}`;
  }, [heroVideo?.id, currentSubtitle, currentTime]);

  if (isLoading) {
    return <HeroFeaturedSectionSkeleton part={part} />;
  }

  const renderHeroCard = () => {
    if (!heroVideo) {
      return (
        <div className="w-full h-full min-h-[320px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col items-center justify-center text-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">
              Chưa có video bài học nào
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
              Kho video hiện tại chưa có video tuyển chọn hoặc bài học nào được phát hành.
            </p>
          </div>
        </div>
      );
    }
    return (
      <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4 sm:gap-5">
        {/* Khung video chạy nền với phụ đề transcript ở góc dưới */}
        <div className="relative w-full aspect-[16/9.5] min-h-[320px] sm:min-h-[380px] lg:min-h-[420px] xl:min-h-[460px] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md group">
          <Link
            href={heroWatchHref}
            className="block w-full h-full cursor-pointer"
          >
            {/* 1. Video chạy nền nếu có playableUrl */}
            {playableUrl && !youtubeId ? (
              <video
                ref={videoRef}
                src={playableUrl}
                autoPlay
                muted={isMuted}
                playsInline
                onLoadedData={() => setHasVideoLoaded(true)}
                onTimeUpdate={(e) => {
                  const ct = e.currentTarget.currentTime;
                  setCurrentTime(ct);
                  if (stopTimeSeconds > 0 && ct >= stopTimeSeconds) {
                    e.currentTarget.pause();
                    setIsStopped(true);
                  }
                }}
                onEnded={() => {
                  setIsStopped(true);
                }}
                className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none transition-opacity duration-500"
              />
            ) : youtubeId ? (
              <iframe
                ref={ytIframeRef}
                key={youtubeId}
                src={ytEmbedUrl}
                onLoad={() => {
                  sendYouTubeListening();
                  if (isStoppedRef.current) {
                    sendYouTubeCommand("mute");
                    sendYouTubeCommand("pauseVideo");
                  } else if (!isMutedRef.current) {
                    sendYouTubeCommand("setVolume", [100]);
                    sendYouTubeCommand("unMute");
                    sendYouTubeCommand("playVideo");
                  } else {
                    sendYouTubeCommand("mute");
                  }
                }}
                title="Hero Background Video"
                className="absolute inset-0 w-full h-full object-cover scale-125 pointer-events-none select-none"
                allow="autoplay; encrypted-media"
              />
            ) : null}

          {/* 2. Ảnh Thumbnail nền dự phòng (hiển thị khi chưa load xong video hoặc video lỗi) */}
          <img
            src={heroVideo.thumbnail}
            alt={heroVideo.title}
            className={cn(
              "absolute inset-0 w-full h-full object-cover transition-opacity duration-700",
              hasVideoLoaded && !youtubeId ? "opacity-0 pointer-events-none" : "opacity-100"
            )}
          />

          {/* Gradient bóng đổ nhẹ */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

          {/* Nút Play trung tâm (chỉ hiện khi video đã dừng, ẩn hoàn toàn khi video đang chạy) */}
          {isStopped && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300 z-10">
              <div className="w-14 h-14 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-xl group-hover:scale-110 group-hover:bg-white transition-all">
                <Play className="w-6 h-6 fill-slate-900 translate-x-0.5" />
              </div>
            </div>
          )}

          {/* Phụ đề transcript tiếng Nhật hiện lên ở dưới video (không nền hộp, dùng đổ bóng chữ để dễ đọc) */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-6.5rem)] w-fit px-3.5 py-1.5 sm:px-4 sm:py-2 text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.9)] z-10 text-center">
            {isStopped ? (
              /* Trạng thái khi dừng sau 5 hoặc 10 phân đoạn */
              <div className="flex items-center justify-center gap-2 animate-in fade-in duration-300">
                <CheckCircle2 className="w-4 h-4 text-[#a3c4ad] shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-[#c7dccd] whitespace-nowrap">
                  Xem tiếp
                </span>
              </div>
            ) : currentSubtitle ? (
              /* Hiển thị transcript segment hiện tại từ backend API */
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-end justify-center gap-x-1.5 gap-y-0.5 font-japanese furigana-line leading-snug text-center">
                  {currentSubtitle.tokens && currentSubtitle.tokens.length > 0 ? (
                    currentSubtitle.tokens.map((token, idx) => (
                      <span key={token.id || idx} className="inline-block">
                        {token.furigana ? (
                          <ruby className="text-xs sm:text-sm font-bold text-white">
                            {token.kanji}
                            <rt className="text-[9px] text-[#c7dccd] font-medium select-none">
                              {token.furigana}
                            </rt>
                          </ruby>
                        ) : (
                          <span className="text-xs sm:text-sm font-bold text-white">
                            {token.kanji}
                          </span>
                        )}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs sm:text-sm font-bold text-white">
                      {currentSubtitle.japanese}
                    </span>
                  )}
                </div>

                {currentSubtitle.vietnamese && (
                  <p className="text-[10px] sm:text-[11px] text-slate-300 font-normal text-center mt-0.5 truncate">
                    {currentSubtitle.vietnamese}
                  </p>
                )}
              </div>
            ) : (
              /* Fallback subtitle nếu video chưa có transcript */
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-end justify-center gap-x-1.5 gap-y-0.5 font-japanese furigana-line leading-snug text-center">
                  {heroVideo.subtitles.map((token, idx) => (
                    <span key={idx} className="inline-block">
                      {token.reading ? (
                        <ruby
                          className={cn(
                            "text-xs sm:text-sm font-bold",
                            token.isHighlighted
                              ? "text-[#c7dccd] font-extrabold underline decoration-2 decoration-[#7da78c] underline-offset-4"
                              : "text-white"
                          )}
                        >
                          {token.surface}
                          <rt className="text-[9px] text-slate-300 font-medium select-none">
                            {token.reading}
                          </rt>
                        </ruby>
                      ) : (
                        <span
                          className={cn(
                            "text-xs sm:text-sm font-bold",
                            token.isHighlighted
                              ? "text-[#c7dccd] font-extrabold underline decoration-2 decoration-[#7da78c] underline-offset-4"
                              : "text-white"
                          )}
                        >
                          {token.surface}
                        </span>
                      )}
                    </span>
                  ))}
                </div>

                {heroVideo.subtitleTranslation && (
                  <p className="text-[10px] sm:text-[11px] text-slate-300 font-normal text-center mt-0.5 truncate">
                    {heroVideo.subtitleTranslation}
                  </p>
                )}
              </div>
            )}
          </div>
          </Link>

          {/* Nút bật/tắt loa ở góc dưới phải để nghe âm thanh video chạy nền */}
          {playableUrl && (
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
              title={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
              className="absolute bottom-3 right-3 z-20 inline-flex items-center justify-center w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm border border-white/15 shadow-md transition-all active:scale-95 cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-white/90" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#a3c4ad]" />
              )}
            </button>
          )}
        </div>

        {/* Thông tin cốt lõi & Các nút hành động nằm dưới video */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]">
                {heroVideo.japaneseTitle || heroVideo.tag}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#2d3436] dark:text-white tracking-tight break-words" title={heroVideo.title}>
              {heroVideo.title}
            </h2>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal leading-relaxed line-clamp-2">
              {heroVideo.description ||
                "Biến mỗi video thành bài học sống động. Chạm trực tiếp vào từng từ trên phụ đề để tra cứu ngữ cảnh tức thì, nghe lại câu và lưu nhanh vào Flashcard SRS."}
            </p>
          </div>

          <div className="flex flex-col gap-2 shrink-0 sm:min-w-[180px]">
            {heroVideo.id ? (
              <Link
                href={heroWatchHref}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] dark:ring-1 dark:ring-[#a3c4ad]/40 text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              >
                {isStopped ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#c7dccd] shrink-0" />
                    <span>Xem tiếp</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current shrink-0" />
                    <span>Bắt đầu xem bài học</span>
                  </>
                )}
              </Link>
            ) : (
              <Link
                href="/upload"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] dark:ring-1 dark:ring-[#a3c4ad]/40 text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>Nhập video đầu tiên</span>
              </Link>
            )}

            <Link
              href="/upload"
              className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-xs"
            >
              <span>Nhập video mới</span>
            </Link>
          </div>
        </div>
      </div>
    );
  };

  const renderRecommendedSection = () => {
    if (!recommendedVideos || recommendedVideos.length === 0) return null;

    const canExpand = recommendedVideos.length > 3;
    const visibleVideos = showAllRecommended ? recommendedVideos : recommendedVideos.slice(0, 3);

    return (
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-extrabold text-[#2d3436] dark:text-white tracking-tight">
            {recommendedTitle || "Video đề xuất dựa trên sở thích của bạn"}
          </h3>
          <button
            type="button"
            onClick={() => {
              if (canExpand) {
                setShowAllRecommended((prev) => !prev);
              } else {
                document
                  .getElementById("video-catalog-sections")
                  ?.scrollIntoView({ behavior: "smooth" });
              }
            }}
            className="text-xs font-semibold text-[#5B8267] dark:text-[#a3c4ad] hover:underline cursor-pointer"
          >
            {canExpand
              ? showAllRecommended
                ? "Thu gọn"
                : `Xem tất cả (${recommendedVideos.length})`
              : "Xem tất cả"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {visibleVideos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      </div>
    );
  };

  if (part === "hero") {
    return renderHeroCard();
  }

  if (part === "recommended") {
    return renderRecommendedSection();
  }

  return (
    <div className="w-full space-y-4">
      {renderHeroCard()}
      {renderRecommendedSection()}
    </div>
  );
}
