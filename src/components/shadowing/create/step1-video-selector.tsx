"use client";

import React, { useState, useEffect } from "react";
import { Film, Video, Search, Clock, Check, Loader2, Sparkles, BookOpen } from "lucide-react";
import { LearnerVideoItem, VideoStatus } from "@/types/video-api";
import { videoApi } from "@/api/video.api";
import { cn } from "@/lib/utils";

function isReadyVideo(video: LearnerVideoItem): boolean {
  const rec = video as unknown as { isDeleted?: boolean; deletedAt?: string | null };
  if (rec.isDeleted || rec.deletedAt) return false;

  const status = video.status;
  if (typeof status === "number") {
    return status === VideoStatus.Ready;
  }

  const normalized = String(status ?? "").trim().toLowerCase();
  return normalized === "ready" || normalized === String(VideoStatus.Ready);
}

interface Step1VideoSelectorProps {
  selectedVideoId: string | null;
  onSelectVideo: (video: LearnerVideoItem | null) => void;
  isLoadingSegments: boolean;
  segmentCount: number;
}

export function Step1VideoSelector({
  selectedVideoId,
  onSelectVideo,
  isLoadingSegments,
  segmentCount,
}: Step1VideoSelectorProps) {
  const [sourceType, setSourceType] = useState<"me" | "curated">("me");
  const [videos, setVideos] = useState<LearnerVideoItem[]>([]);
  const [isLoadingVideos, setIsLoadingVideos] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    let isMounted = true;
    setIsLoadingVideos(true);

    const fetchVideos = async () => {
      try {
        const res =
          sourceType === "me"
            ? await videoApi.getMyVideos({ pageSize: 50 })
            : await videoApi.getCuratedVideos({ pageSize: 50 });
        if (isMounted) {
          setVideos((res.items || []).filter(isReadyVideo));
        }
      } catch {
        if (isMounted) setVideos([]);
      } finally {
        if (isMounted) setIsLoadingVideos(false);
      }
    };

    fetchVideos();

    return () => {
      isMounted = false;
    };
  }, [sourceType]);

  const filteredVideos = videos.filter((v) =>
    (v.title || "").toLowerCase().includes(searchTerm.toLowerCase().trim())
  );

  const selectedVideo = videos.find((v) => v.id === selectedVideoId) || null;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-[#5B8267] text-white text-xs font-bold flex items-center justify-center shrink-0">
            1
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Chọn video bài học
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lựa chọn video có hội thoại để trích xuất các phân đoạn luyện nói
            </p>
          </div>
        </div>
      </div>

      {/* Source Toggle & Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Toggle */}
        <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0 self-start">
          <button
            type="button"
            onClick={() => {
              setSourceType("me");
              onSelectVideo(null);
            }}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
              sourceType === "me"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            Video của tôi
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceType("curated");
              onSelectVideo(null);
            }}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
              sourceType === "curated"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            Video tuyển chọn
          </button>
        </div>

        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên video..."
            className="w-full pl-9 pr-3.5 py-1.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-750 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
          />
        </div>
      </div>

      {/* Video Selection Grid / List */}
      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
        {isLoadingVideos ? (
          <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#5B8267]" />
            <span className="text-xs">Đang tải danh sách video...</span>
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            Không tìm thấy video nào phù hợp
          </div>
        ) : (
          filteredVideos.map((v) => {
            const isSelected = v.id === selectedVideoId;
            return (
              <div
                key={v.id}
                onClick={() => onSelectVideo(v)}
                className={cn(
                  "p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 text-left",
                  isSelected
                    ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10"
                    : "border-slate-200 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
                      isSelected
                        ? "bg-[#5B8267] text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                    )}
                  >
                    <Film className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {v.title || "Video không có tiêu đề"}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      {v.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{v.duration}</span>
                        </span>
                      )}
                      {v.contentCategory?.name && (
                        <span>• {v.contentCategory.name}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full border flex items-center justify-center transition-all",
                      isSelected
                        ? "border-[#5B8267] bg-[#5B8267] text-white"
                        : "border-slate-300 dark:border-slate-600"
                    )}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Selected Video Meta Badge */}
      {selectedVideo && (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 truncate">
            <Video className="w-4 h-4 text-[#5B8267] shrink-0" />
            <span className="truncate font-medium">{selectedVideo.title}</span>
          </div>

          <div className="shrink-0 font-semibold text-slate-500 dark:text-slate-400">
            {isLoadingSegments ? (
              <span className="inline-flex items-center gap-1 text-[#5B8267]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang nạp phân đoạn...</span>
              </span>
            ) : (
              <span>{segmentCount} phân đoạn hội thoại</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

