"use client";

import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from "react";
import { Video as VideoIcon, Settings, Check, ExternalLink } from "lucide-react";
import { VideoDetailDto } from "@/types/video";
import { formatDuration } from "./room-utils";

export interface RoomVideoRef {
  seekTo: (timeSeconds: number) => void;
  playSegment: (start: number, end: number) => Promise<void>;
  pause: () => void;
  getCurrentTime: () => number;
}

interface RoomVideoSyncProps {
  video: VideoDetailDto | null;
  materialRange: { start: number; end: number } | null;
  autoSeek: boolean;
  onAutoSeekChange: (val: boolean) => void;
  onTimeUpdate?: (currentTime: number) => void;
}

export const RoomVideoSync = forwardRef<RoomVideoRef, RoomVideoSyncProps>(
  function RoomVideoSync(
    { video, materialRange, autoSeek, onAutoSeekChange, onTimeUpdate },
    ref
  ) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const [overrideUrl, setOverrideUrl] = useState("");
    const [activeVideoSrc, setActiveVideoSrc] = useState("");
    const [showOverride, setShowOverride] = useState(false);
    const segmentIntervalRef = useRef<NodeJS.Timeout | null>(null);

    // Resolve initial video URL from mediaAssets
    useEffect(() => {
      if (!video) return;
      const assets = video.mediaAssets || [];
      const bestAsset =
        assets.find(
          (a) =>
            /video/i.test(a.mediaType || "") ||
            /^video\//i.test(a.contentType || "")
        ) || assets[0];

      if (bestAsset?.storageKey) {
        if (/^https?:\/\//i.test(bestAsset.storageKey)) {
          setActiveVideoSrc(bestAsset.storageKey);
        } else {
          const mediaBase = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "").replace(/\/+$/, "");
          if (mediaBase) {
            setActiveVideoSrc(`${mediaBase}/${bestAsset.storageKey.replace(/^\/+/, "")}`);
          }
        }
      }
    }, [video]);

    // Handle material start time on metadata load
    const handleLoadedMetadata = () => {
      if (videoRef.current && materialRange && materialRange.start > 0) {
        videoRef.current.currentTime = materialRange.start;
      }
    };

    // Clip playback to material end timestamp
    const handleTimeUpdate = () => {
      const el = videoRef.current;
      if (!el) return;
      const t = el.currentTime;

      if (materialRange && t >= materialRange.end && !el.paused) {
        el.pause();
      }

      if (onTimeUpdate) {
        onTimeUpdate(t);
      }
    };

    useImperativeHandle(ref, () => ({
      seekTo: (timeSeconds: number) => {
        if (videoRef.current) {
          videoRef.current.currentTime = timeSeconds;
        }
      },
      playSegment: (start: number, end: number) => {
        return new Promise<void>((resolve) => {
          const el = videoRef.current;
          if (!el) {
            resolve();
            return;
          }

          if (segmentIntervalRef.current) {
            clearInterval(segmentIntervalRef.current);
          }

          el.currentTime = start;
          el.play()
            .then(() => {
              segmentIntervalRef.current = setInterval(() => {
                if (!el || el.currentTime >= end || el.paused || el.ended) {
                  if (segmentIntervalRef.current) clearInterval(segmentIntervalRef.current);
                  el?.pause();
                  resolve();
                }
              }, 60);
            })
            .catch(() => {
              resolve();
            });
        });
      },
      pause: () => {
        if (segmentIntervalRef.current) {
          clearInterval(segmentIntervalRef.current);
        }
        videoRef.current?.pause();
      },
      getCurrentTime: () => {
        return videoRef.current?.currentTime || 0;
      },
    }));

    const applyOverrideUrl = () => {
      if (overrideUrl.trim()) {
        setActiveVideoSrc(overrideUrl.trim());
      }
    };

    return (
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
        <div className="p-3.5 border-b border-border/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <VideoIcon className="w-4 h-4 text-[#5B8267]" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Video tham chiếu
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSeek}
                onChange={(e) => onAutoSeekChange(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-[#5B8267] focus:ring-[#5B8267]"
              />
              <span>Tự tua tới câu thoại</span>
            </label>

            <button
              type="button"
              onClick={() => setShowOverride(!showOverride)}
              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Cài đặt đường dẫn video"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Video Canvas Container */}
        <div className="relative aspect-video bg-black flex items-center justify-center">
          {activeVideoSrc ? (
            <video
              ref={videoRef}
              src={activeVideoSrc}
              controls
              playsInline
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="text-center p-6 text-muted-foreground">
              <VideoIcon className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-xs">Chưa có liên kết video trực tiếp.</p>
              <button
                type="button"
                onClick={() => setShowOverride(true)}
                className="mt-2 text-xs text-[#5B8267] hover:underline"
              >
                Nhập URL video thủ công
              </button>
            </div>
          )}
        </div>

        {/* Sub-bar with boundaries and override options */}
        <div className="p-3 bg-muted/30 border-t border-border/60 text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2 text-muted-foreground">
            <span>
              {materialRange
                ? `Đoạn trích luyện: ${formatDuration(materialRange.start)} – ${formatDuration(
                    materialRange.end
                  )}`
                : "Toàn bộ video"}
            </span>

            {video?.title && (
              <span className="truncate max-w-[240px] text-foreground font-medium">
                {video.title}
              </span>
            )}
          </div>

          {showOverride && (
            <div className="mt-2.5 pt-2.5 border-t border-border flex items-center gap-2">
              <input
                type="text"
                value={overrideUrl}
                onChange={(e) => setOverrideUrl(e.target.value)}
                placeholder="Dán link video trực tiếp (https://...)"
                className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
              />
              <button
                type="button"
                onClick={applyOverrideUrl}
                className="px-3 py-1 text-xs font-medium rounded-lg text-white bg-[#5B8267] hover:bg-[#476952] transition-colors"
              >
                Áp dụng
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
);

