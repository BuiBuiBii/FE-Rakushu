"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Film,
  Clock,
  Calendar,
  Play,
  Search,
  FolderOpen,
} from "lucide-react";
import { LearnerVideoItem } from "@/types/video-api";
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from "@/lib/youtube";
import {
  formatDisplayDate,
  parseDurationToSeconds,
  formatSecondsToTime,
  normalizeSourceType,
  getSourceTypeLabel,
  normalizeVideoStatus,
  getVideoStatusConfig,
} from "@/services/admin-materials.service";
import { cn } from "@/lib/utils";

function resolveAssetUrl(raw?: string | null): string | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;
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

function resolveVideoThumbnailUrl(video: LearnerVideoItem): string | null {
  const directThumb =
    resolveAssetUrl(video.thumbnail) ||
    resolveAssetUrl((video as { thumbnailUrl?: string }).thumbnailUrl);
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

  const ytId = extractYouTubeVideoId(video.sourceUrl);
  if (ytId) return getYouTubeThumbnailUrl(ytId);

  return null;
}

function resolveVideoPreviewUrl(video: LearnerVideoItem): string | null {
  const videoAsset = video.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "video" ||
      a.mediaType?.toLowerCase() === "preview" ||
      a.contentType?.toLowerCase().startsWith("video/")
  );
  return (
    resolveAssetUrl((videoAsset as { url?: string } | undefined)?.url) ||
    resolveAssetUrl(videoAsset?.storageKey)
  );
}

interface MaterialsDrilldownModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badgeText: string;
  badgeColor?: string;
  videos: LearnerVideoItem[];
  onSelectVideo?: (video: LearnerVideoItem) => void;
  hideBackdrop?: boolean;
}

export function MaterialsDrilldownModal({
  isOpen,
  onClose,
  title,
  subtitle,
  badgeText,
  badgeColor = "#5B8267",
  videos,
  onSelectVideo,
  hideBackdrop = false,
}: MaterialsDrilldownModalProps) {
  const [mounted, setMounted] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>(
    {}
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on ESC key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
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
      const modalBox = document.getElementById("drilldown-modal-content");
      if (modalBox && !modalBox.contains(e.target as Node)) {
        e.preventDefault();
      }
    };

    const handleTouchOutside = (e: TouchEvent) => {
      const modalBox = document.getElementById("drilldown-modal-content");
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

  // Reset search when modal opens or closes
  useEffect(() => {
    if (isOpen) {
      setSearchTerm("");
      setFailedThumbIds({});
    }
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  const filtered = videos.filter((v) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    const titleMatch = (v.title || "").toLowerCase().includes(q);
    const catMatch = (v.contentCategory?.name || "").toLowerCase().includes(q);
    const authorMatch = (v.learner?.fullName || "").toLowerCase().includes(q);
    return titleMatch || catMatch || authorMatch;
  });

  return createPortal(
    <div
      onClick={onClose}
      className={cn(
        "fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 cursor-pointer transition-colors duration-200",
        hideBackdrop
          ? "bg-transparent"
          : "bg-slate-900/60 backdrop-blur-sm"
      )}
      style={{ margin: 0, top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <div
        id="drilldown-modal-content"
        className="relative w-full max-w-3xl max-h-[85vh] bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden cursor-default my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: badgeColor }}
              />
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {title}
              </h3>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-bold"
                style={{
                  backgroundColor: `${badgeColor}18`,
                  color: badgeColor,
                }}
              >
                {badgeText}
              </span>
            </div>
            {subtitle && (
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-2xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            aria-label="Đóng modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SEARCH FILTER BAR */}
        <div className="px-5 py-2.5 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/60 dark:bg-slate-800/30 flex items-center gap-2.5 shrink-0">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Tìm nhanh theo tên bài học, chuyên ngành hoặc tác giả..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent text-xs text-slate-800 dark:text-slate-200 outline-none placeholder:text-slate-400"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              Xóa
            </button>
          )}
        </div>

        {/* MODAL BODY: DANH SÁCH BÀI HỌC THẬT */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 dark:text-slate-500 flex flex-col items-center justify-center gap-2">
              <FolderOpen className="w-8 h-8 opacity-40 text-slate-400" />
              <span>Không tìm thấy bài học nào phù hợp.</span>
            </div>
          ) : (
            filtered.map((video, idx) => {
              const srcConfig = getSourceTypeLabel(normalizeSourceType(video.sourceType));
              const statusConfig = getVideoStatusConfig(normalizeVideoStatus(video.status));
              const durationSec = parseDurationToSeconds(video.duration);
              const thumbUrl = !failedThumbIds[video.id]
                ? resolveVideoThumbnailUrl(video)
                : null;
              const videoPreviewUrl = !thumbUrl
                ? resolveVideoPreviewUrl(video)
                : null;

              return (
                <div
                  key={video.id || idx}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-800/30 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 hover:border-slate-200 dark:hover:border-slate-700 transition-all group"
                >
                  {/* Thumbnail & Video Info */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="relative w-16 sm:w-20 h-11 sm:h-12 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0 border border-slate-200/60 dark:border-slate-700/60">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={video.title || "Video thumbnail"}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={() =>
                            setFailedThumbIds((prev) =>
                              prev[video.id] ? prev : { ...prev, [video.id]: true }
                            )
                          }
                        />
                      ) : videoPreviewUrl ? (
                        <video
                          src={`${videoPreviewUrl}#t=1`}
                          preload="metadata"
                          muted
                          playsInline
                          className="w-full h-full object-cover pointer-events-none"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Film className="w-5 h-5" />
                        </div>
                      )}
                      {onSelectVideo && (
                        <div
                          onClick={() => onSelectVideo(video)}
                          className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer text-white"
                        >
                          <Play className="w-5 h-5 fill-white" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4
                        onClick={() => onSelectVideo?.(video)}
                        className={cn(
                          "text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate",
                          onSelectVideo && "cursor-pointer hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
                        )}
                        title={video.title}
                      >
                        {video.title || "Chưa đặt tiêu đề"}
                      </h4>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                        {/* Duration */}
                        <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {formatSecondsToTime(durationSec)}
                        </span>
                        <span>•</span>
                        {/* Category */}
                        {video.contentCategory?.name && (
                          <>
                            <span className="text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                              {video.contentCategory.name}
                            </span>
                            <span>•</span>
                          </>
                        )}
                        {/* Source */}
                        <span className="text-slate-500 dark:text-slate-400">
                          {srcConfig.label}
                        </span>
                        {video.createdAt && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatDisplayDate(video.createdAt)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Status Badge & Preview Button */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[10px] font-bold border",
                        statusConfig.badgeClass
                      )}
                    >
                      {statusConfig.label}
                    </span>

                    {onSelectVideo && (
                      <button
                        type="button"
                        onClick={() => onSelectVideo(video)}
                        className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#4a6b54] hover:text-white dark:hover:bg-[#6b9678] dark:hover:text-white text-slate-600 dark:text-slate-300 text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                        title="Xem chi tiết video và phụ đề"
                      >
                        <Play className="w-3 h-3" />
                        <span className="hidden sm:inline">Xem</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="p-4 sm:px-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span>
            Hiển thị <strong className="text-slate-800 dark:text-slate-200">{filtered.length}</strong> / {videos.length} bài học thực tế từ cơ sở dữ liệu
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold hover:opacity-90 transition-opacity cursor-pointer text-xs"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
