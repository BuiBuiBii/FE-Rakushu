"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Video,
  Search,
  AlertCircle,
  Clock,
  Tag,
  FolderOpen,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Link2,
} from "lucide-react";
import { videoApi } from "@/api";
import {
  LearnerVideoItem,
  resolveVideoRejectionReason,
} from "@/types/video-api";
import { getApiErrorMessage } from "@/lib/api-error";
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from "@/lib/youtube";
import { formatAdminDateTime } from "./user-shadowing-helpers";

interface UserUploadedVideosTabProps {
  userId: string;
  userName?: string;
}

const PAGE_SIZE = 10;

const VIDEO_STATUS_MAP: Record<string, { label: string; className: string }> = {
  ready: {
    label: "Sẵn sàng",
    className:
      "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50",
  },
  approved: {
    label: "Đã duyệt",
    className:
      "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50",
  },
  published: {
    label: "Đã xuất bản",
    className:
      "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50",
  },
  processing: {
    label: "Đang xử lý",
    className:
      "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
  },
  importing: {
    label: "Đang nhập",
    className:
      "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
  },
  moderating: {
    label: "Đang kiểm duyệt",
    className:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
  },
  reviewing: {
    label: "Chờ duyệt",
    className:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
  },
  pending: {
    label: "Đang chờ",
    className:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
  },
  rejected: {
    label: "Bị từ chối",
    className:
      "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
  },
  draft: {
    label: "Bản nháp",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  },
  archived: {
    label: "Đã lưu trữ",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700",
  },
};

function getVideoStatusBadge(status?: string | null) {
  const key = String(status || "").toLowerCase().trim();
  return (
    VIDEO_STATUS_MAP[key] || {
      label: status || "Không rõ",
      className:
        "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    }
  );
}

function getSourceTypeLabel(sourceType?: string | null): string {
  const key = String(sourceType || "").toLowerCase();
  if (key === "uploadedbylearner") return "Tải tệp lên";
  if (key === "importedfromexternal") return "Nhập từ link ngoài";
  if (key === "curated") return "Biên tập viên";
  return sourceType || "Video";
}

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

  const ytId = extractYouTubeVideoId(video.sourceUrl);
  if (ytId) return getYouTubeThumbnailUrl(ytId);

  return null;
}

function resolveVideoPreviewUrl(video: LearnerVideoItem): string | null {
  const videoAsset = video.mediaAssets?.find(
    (a) =>
      a.mediaType?.toLowerCase() === "video" ||
      a.contentType?.toLowerCase().startsWith("video/")
  );
  return (
    resolveAssetUrl((videoAsset as { url?: string } | undefined)?.url) ||
    resolveAssetUrl(videoAsset?.storageKey)
  );
}

export function UserUploadedVideosTab({
  userId,
  userName,
}: UserUploadedVideosTabProps) {
  const [videos, setVideos] = useState<LearnerVideoItem[]>([]);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>(
    {}
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPageNumber(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchVideos = useCallback(async () => {
    if (!userId) return;
    try {
      setIsLoading(true);
      setErrorMsg(null);
      setFailedThumbIds({});
      const res = await videoApi.getAllVideos({
        userId,
        pageNumber,
        pageSize: PAGE_SIZE,
        ...(debouncedSearch ? { searchKey: debouncedSearch } : {}),
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
      });
      const rawItems = Array.isArray(res?.items) ? res.items : [];
      setVideos(rawItems);
      setTotalPages(Math.max(1, res?.totalPages || 1));
      setTotalCount(res?.totalCount || 0);

      // Hydrate mediaAssets/thumbnail from detail endpoint for videos missing thumbnail in list payload
      const missingThumbItems = rawItems.filter(
        (item) => !resolveVideoThumbnailUrl(item)
      );
      if (missingThumbItems.length > 0) {
        Promise.allSettled(
          missingThumbItems.map((item) => videoApi.getVideoById(item.id))
        ).then((results) => {
          const enrichedById = new Map<string, LearnerVideoItem>();
          results.forEach((result) => {
            if (result.status === "fulfilled" && result.value) {
              const detail =
                (result.value as { data?: LearnerVideoItem }).data ||
                result.value;
              if (detail?.id) {
                enrichedById.set(detail.id, detail);
              }
            }
          });
          if (enrichedById.size === 0) return;
          setVideos((prev) =>
            prev.map((v) => {
              const detail = enrichedById.get(v.id);
              return detail ? { ...v, ...detail } : v;
            })
          );
        });
      }
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(err, "Không thể tải danh sách video của người dùng.")
      );
      setVideos([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId, pageNumber, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  return (
    <div className="space-y-4">
      {/* Filter & Summary Bar */}
      <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm theo tiêu đề video..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPageNumber(1);
            }}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="Ready">Sẵn sàng (Ready)</option>
            <option value="Processing">Đang xử lý (Processing)</option>
            <option value="Reviewing">Chờ duyệt (Reviewing)</option>
            <option value="Pending">Đang chờ (Pending)</option>
            <option value="Rejected">Bị từ chối (Rejected)</option>
            <option value="Draft">Bản nháp (Draft)</option>
            <option value="Archived">Đã lưu trữ (Archived)</option>
          </select>

          <span className="px-2.5 py-1 rounded-lg bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 text-xs font-bold font-mono">
            {totalCount} video
          </span>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Đang tải danh sách video của {userName || "người dùng"}...
          </p>
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-5 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={fetchVideos}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      ) : videos.length === 0 ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 text-center space-y-2">
          <Video className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Chưa có video nào được tải lên
          </p>
          <p className="text-xs text-slate-400">
            {debouncedSearch || statusFilter !== "ALL"
              ? "Không có video nào khớp với bộ lọc hiện tại."
              : "Người dùng này chưa tải lên hoặc nhập video nào vào hệ thống."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {videos.map((video) => {
            const statusInfo = getVideoStatusBadge(video.status);
            const isExpanded = expandedId === video.id;
            const isRejected =
              String(video.status || "").toLowerCase() === "rejected";
            const thumbnailUrl = !failedThumbIds[video.id]
              ? resolveVideoThumbnailUrl(video)
              : null;
            const videoPreviewUrl = !thumbnailUrl
              ? resolveVideoPreviewUrl(video)
              : null;

            return (
              <div
                key={video.id}
                className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  {/* Thumbnail */}
                  <div className="relative w-full sm:w-44 h-28 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60 shrink-0 flex items-center justify-center">
                    {thumbnailUrl ? (
                      <img
                        src={thumbnailUrl}
                        alt={video.title}
                        className="w-full h-full object-cover"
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
                      <Video className="w-7 h-7 text-slate-400" />
                    )}
                    {video.duration && (
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-mono">
                        {video.duration}
                      </span>
                    )}
                  </div>

                  {/* Metadata */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                          {video.title || "Video chưa đặt tên"}
                        </h4>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${statusInfo.className}`}
                        >
                          {statusInfo.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                          {getSourceTypeLabel(video.sourceType)}
                        </span>
                        {video.contentCategory?.name && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] font-medium">
                            <Tag className="w-3 h-3" />
                            {video.contentCategory.name}
                          </span>
                        )}
                        {video.series?.name && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 font-medium">
                            <FolderOpen className="w-3 h-3" />
                            {video.series.name}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatAdminDateTime(video.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-mono text-slate-400 truncate max-w-[260px]">
                        ID: {video.id}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : video.id)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          <span>{isExpanded ? "Thu gọn" : "Chi tiết"}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {isRejected && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    <span className="font-bold">Lý do từ chối: </span>
                    <span>{resolveVideoRejectionReason(video)}</span>
                  </div>
                )}

                {isExpanded && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-400 block">
                        Mô tả video
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                        {video.description || "Không có mô tả."}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 block">
                          Slug
                        </span>
                        <span className="font-mono text-slate-600 dark:text-slate-300 break-all">
                          {video.slug || "—"}
                        </span>
                      </div>
                      {video.sourceUrl && (
                        <div>
                          <span className="text-[11px] font-semibold text-slate-400 block">
                            Liên kết nguồn
                          </span>
                          <a
                            href={video.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#b5dec0] hover:underline break-all"
                          >
                            <Link2 className="w-3 h-3 shrink-0" />
                            <span>{video.sourceUrl}</span>
                          </a>
                        </div>
                      )}
                      {video.mediaAssets && video.mediaAssets.length > 0 && (
                        <div>
                          <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                            Media Assets ({video.mediaAssets.length})
                          </span>
                          <div className="space-y-1">
                            {video.mediaAssets.map((asset) => (
                              <div
                                key={asset.id}
                                className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate"
                                title={asset.storageKey}
                              >
                                [{asset.mediaType}] {asset.storageKey}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Trang {pageNumber} / {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pageNumber <= 1}
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Trước</span>
                </button>
                <button
                  type="button"
                  disabled={pageNumber >= totalPages}
                  onClick={() =>
                    setPageNumber((p) => Math.min(totalPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <span>Sau</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
