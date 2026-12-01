"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Film,
  Clock,
  Calendar,
  FolderKanban,
  Tag,
  User,
  HardDrive,
  ExternalLink,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { LearnerVideoItem } from "@/types/video-api";
import { videoApi } from "@/api/video.api";
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from "@/lib/youtube";
import {
  formatDisplayDate,
  formatSecondsToTime,
  parseDurationToSeconds,
  normalizeSourceType,
  getSourceTypeLabel,
  normalizeVideoStatus,
  getVideoStatusConfig,
} from "@/services/admin-materials.service";
import { cn } from "@/lib/utils";

interface VideoPreviewModalProps {
  video: LearnerVideoItem | null;
  isOpen: boolean;
  onClose: () => void;
}

function resolveAssetUrl(raw?: string | null): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }
  const baseUrl =
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
  return `${baseUrl}/${trimmed.replace(/^\/+/, "")}`;
}

function extractPlayableUrl(video: LearnerVideoItem): string {
  const videoAsset = video.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "video" ||
      a.mediaType?.toLowerCase() === "preview" ||
      a.contentType?.toLowerCase().startsWith("video/")
  );
  const assetUrl =
    resolveAssetUrl((videoAsset as { url?: string } | undefined)?.url) ||
    resolveAssetUrl(videoAsset?.storageKey);
  if (assetUrl) return assetUrl;

  if (video.sourceUrl && !extractYouTubeVideoId(video.sourceUrl)) {
    return resolveAssetUrl(video.sourceUrl);
  }
  return "";
}

function extractPosterUrl(video: LearnerVideoItem, ytId?: string | null): string {
  const directThumb = resolveAssetUrl(video.thumbnail);
  if (directThumb) return directThumb;

  const thumbAsset = video.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "thumbnail" ||
      a.contentType?.toLowerCase().startsWith("image/")
  );
  const assetUrl =
    resolveAssetUrl((thumbAsset as { url?: string } | undefined)?.url) ||
    resolveAssetUrl(thumbAsset?.storageKey);
  if (assetUrl) return assetUrl;

  const seriesThumb = resolveAssetUrl(video.series?.thumbnailKey);
  if (seriesThumb) return seriesThumb;

  if (ytId) return getYouTubeThumbnailUrl(ytId);
  return "";
}

export function VideoPreviewModal({
  video,
  isOpen,
  onClose,
}: VideoPreviewModalProps) {
  const [mounted, setMounted] = useState(false);
  const [freshVideo, setFreshVideo] = useState<LearnerVideoItem | null>(null);
  const [isRefreshingUrl, setIsRefreshingUrl] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeVideo = freshVideo && freshVideo.id === video?.id ? freshVideo : video;

  const youtubeId = useMemo(() => {
    if (!activeVideo) return null;
    return (
      extractYouTubeVideoId(activeVideo.sourceUrl) ||
      extractYouTubeVideoId((activeVideo as { youtubeUrl?: string }).youtubeUrl)
    );
  }, [activeVideo]);

  // Refresh presigned S3 media URLs when opening modal so expired links never fail playback
  const refreshVideoDetail = async (targetId: string) => {
    setIsRefreshingUrl(true);
    setPlaybackError(false);
    try {
      const detail = await videoApi.getVideoById(targetId);
      const unwrapped = (detail as { data?: LearnerVideoItem })?.data || detail;
      if (unwrapped?.id) {
        setFreshVideo(unwrapped);
      }
    } catch {
      // Keep existing video object from list if detail call fails
    } finally {
      setIsRefreshingUrl(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !video) {
      setFreshVideo(null);
      setPlaybackError(false);
      return;
    }

    setPlaybackError(false);
    const yt = extractYouTubeVideoId(video.sourceUrl);
    if (!yt) {
      refreshVideoDetail(video.id);
    }
  }, [isOpen, video]);

  // Capture ESC before underlying drill-down modal so pressing ESC closes ONLY this preview modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isOpen, onClose]);

  // Lock background scroll safely while preserving parent modal lock state
  useEffect(() => {
    if (!isOpen) return;

    const mainEl = document.querySelector("main");
    const originalMainOverflow = mainEl ? mainEl.style.overflow : "";
    if (mainEl) mainEl.style.overflow = "hidden";

    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      if (mainEl) mainEl.style.overflow = originalMainOverflow;
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
    };
  }, [isOpen]);

  if (!isOpen || !activeVideo || !mounted) return null;

  const sourceConfig = getSourceTypeLabel(normalizeSourceType(activeVideo.sourceType));
  const statusConfig = getVideoStatusConfig(normalizeVideoStatus(activeVideo.status));
  const durationSec = parseDurationToSeconds(activeVideo.duration);
  const playableUrl = extractPlayableUrl(activeVideo);
  const posterUrl = extractPosterUrl(activeVideo, youtubeId);

  const assetTypes = Array.from(
    new Set(
      (activeVideo.mediaAssets || [])
        .map((a) => a.mediaType)
        .filter(Boolean)
    )
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 cursor-pointer"
      onClick={onClose}
    >
      <div
        id="video-preview-modal-content"
        className="relative w-full max-w-3xl bg-white dark:bg-[#0f1722] border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200 cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0",
                sourceConfig.badgeClass
              )}
            >
              <Film className="w-3 h-3" />
              <span>{sourceConfig.label}</span>
            </span>
            <h2
              className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate font-sans"
              title={activeVideo.title}
            >
              {activeVideo.title || "Chưa đặt tiêu đề"}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={cn(
                "hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                statusConfig.badgeClass
              )}
            >
              {statusConfig.label}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-2xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Đóng cửa sổ xem thử (ESC)"
              aria-label="Đóng cửa sổ xem thử"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 16:9 Video Player Stage */}
        <div className="relative w-full aspect-video bg-neutral-950 flex items-center justify-center overflow-hidden">
          {youtubeId ? (
            <iframe
              src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`}
              title={activeVideo.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full absolute inset-0 border-0"
            />
          ) : isRefreshingUrl && !playableUrl ? (
            <div className="flex flex-col items-center justify-center gap-2 text-slate-300 text-xs">
              <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
              <span>Đang kết nối tệp video từ máy chủ lưu trữ...</span>
            </div>
          ) : playableUrl && !playbackError ? (
            <video
              key={playableUrl}
              src={playableUrl}
              poster={posterUrl || undefined}
              controls
              autoPlay
              playsInline
              onError={() => setPlaybackError(true)}
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-center px-6 py-8 max-w-md space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-amber-400">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">
                  {playbackError
                    ? "Không thể phát tệp video này"
                    : "Chưa có tệp video khả dụng"}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {playbackError
                    ? "Liên kết lưu trữ có thể đã hết phiên hoặc định dạng tệp chưa sẵn sàng. Hãy thử làm mới liên kết phát."
                    : "Bài học này hiện chưa có tệp video hoàn chỉnh trên máy chủ lưu trữ."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {playbackError && (
                  <button
                    type="button"
                    disabled={isRefreshingUrl}
                    onClick={() => refreshVideoDetail(activeVideo.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <RefreshCw
                      className={cn("w-3.5 h-3.5", isRefreshingUrl && "animate-spin")}
                    />
                    <span>Làm mới liên kết phát</span>
                  </button>
                )}
                {activeVideo.sourceUrl && (
                  <a
                    href={activeVideo.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Mở nguồn gốc</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Compact Infrastructure & Metadata Footer */}
        <div className="px-5 py-3.5 bg-white dark:bg-[#0f1722] border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
              <span>{formatSecondsToTime(durationSec)}</span>
            </span>

            {activeVideo.contentCategory?.name && (
              <span className="inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                <span>{activeVideo.contentCategory.name}</span>
              </span>
            )}

            {activeVideo.series?.name && (
              <span className="inline-flex items-center gap-1.5">
                <FolderKanban className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {activeVideo.series.name}
                </span>
              </span>
            )}

            {activeVideo.learner?.fullName && (
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>{activeVideo.learner.fullName}</span>
              </span>
            )}

            {activeVideo.createdAt && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{formatDisplayDate(activeVideo.createdAt)}</span>
              </span>
            )}
          </div>

          {assetTypes.length > 0 && (
            <div className="inline-flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <div className="flex items-center gap-1">
                {assetTypes.map((type) => (
                  <span
                    key={type}
                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-semibold text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70"
                  >
                    {type}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
