"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Film,
  Lock,
  RotateCw,
} from "lucide-react";
import { videoApi } from "@/api";
import { mapLearnerVideoToIngestionRequest } from "@/services/curator-requests-mapper";
import { IngestionRequest } from "@/types/curator-requests";
import { LearnerVideoItem } from "@/types/video-api";
import { CuratorVideoStatusBadge } from "@/components/curator/curator-video-status-badge";
import { getApiErrorMessage } from "@/lib/api-error";

const PAGE_SIZE = 9;
const FALLBACK_THUMBNAIL =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";

export type ProcessingVideoOwnerFilter = "all" | "learner" | "curator";

interface ProcessingVideoDirectoryProps {
  searchQuery: string;
  videoOwnerFilter: ProcessingVideoOwnerFilter;
  selectedVideoId: string | null;
  isCollapsed: boolean;
  onCollapse: () => void;
  onSelectVideoForLogs: (videoId: string, videoTitle: string) => void;
  onResetFilters: () => void;
  onVideosLoaded?: (items: LearnerVideoItem[]) => void;
  onTotalCountChange?: (count: number) => void;
}

export function ProcessingVideoDirectory({
  searchQuery,
  videoOwnerFilter,
  selectedVideoId,
  isCollapsed,
  onCollapse,
  onSelectVideoForLogs,
  onResetFilters,
  onVideosLoaded,
  onTotalCountChange,
}: ProcessingVideoDirectoryProps) {
  const [requests, setRequests] = useState<IngestionRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [serverPagination, setServerPagination] = useState({
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  useEffect(() => {
    setPageNumber(1);
  }, [searchQuery, videoOwnerFilter]);

  const fetchVideos = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);

    try {
      const trimmedSearch = searchQuery.trim();
      const isClientOwnerFiltered = videoOwnerFilter !== "all";
      const data = await videoApi.getAllVideos({
        pageNumber: isClientOwnerFiltered ? 1 : pageNumber,
        pageSize: isClientOwnerFiltered ? 100 : PAGE_SIZE,
        ...(trimmedSearch ? { searchKey: trimmedSearch } : {}),
      });

      const rawItems = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(
              (data as { data?: { items?: LearnerVideoItem[] } })?.data?.items
            )
          ? ((data as { data?: { items?: LearnerVideoItem[] } }).data?.items ??
            [])
          : [];

      if (rawItems.length > 0 && onVideosLoaded) {
        onVideosLoaded(rawItems);
      }

      const mapped = rawItems.map((item) =>
        mapLearnerVideoToIngestionRequest(item)
      );
      setRequests(mapped);

      if (!isClientOwnerFiltered) {
        setServerPagination({
          totalPages: data?.totalPages || 1,
          totalCount: data?.totalCount ?? mapped.length,
          hasNextPage: Boolean(data?.hasNextPage),
          hasPreviousPage: Boolean(data?.hasPreviousPage),
        });
      }
    } catch (err) {
      setApiError(
        getApiErrorMessage(err, "Không thể tải danh sách video từ máy chủ.")
      );
      setRequests([]);
    } finally {
      setIsLoading(false);
    }
  }, [pageNumber, searchQuery, videoOwnerFilter, onVideosLoaded]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const filteredByOwner = useMemo(() => {
    if (videoOwnerFilter === "all") return requests;
    return requests.filter((req) =>
      videoOwnerFilter === "curator"
        ? req.isCuratorUpload
        : !req.isCuratorUpload
    );
  }, [requests, videoOwnerFilter]);

  const isClientPaginated = videoOwnerFilter !== "all";
  const totalCount = isClientPaginated
    ? filteredByOwner.length
    : serverPagination.totalCount || filteredByOwner.length;
  const totalPages = isClientPaginated
    ? Math.max(1, Math.ceil(filteredByOwner.length / PAGE_SIZE))
    : Math.max(1, serverPagination.totalPages);

  useEffect(() => {
    onTotalCountChange?.(totalCount);
  }, [totalCount, onTotalCountChange]);

  const displayedRequests = useMemo(() => {
    if (!isClientPaginated) return filteredByOwner;
    const safePage = Math.min(pageNumber, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredByOwner.slice(start, start + PAGE_SIZE);
  }, [filteredByOwner, isClientPaginated, pageNumber, totalPages]);

  const hasPreviousPage = isClientPaginated
    ? pageNumber > 1
    : serverPagination.hasPreviousPage || pageNumber > 1;
  const hasNextPage = isClientPaginated
    ? pageNumber < totalPages
    : serverPagination.hasNextPage || pageNumber < totalPages;

  return (
    <div
      className={`grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out ${
        isCollapsed
          ? "grid-rows-[0fr] opacity-0 mt-0 pointer-events-none"
          : "grid-rows-[1fr] opacity-100 mt-3"
      }`}
    >
      <div className="overflow-hidden">
        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
          {/* Video Cards Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 animate-pulse">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70"
                />
              ))}
            </div>
          ) : apiError ? (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 px-3 py-2.5 flex items-center justify-between gap-2 text-xs text-rose-600 dark:text-rose-400">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{apiError}</span>
              </div>
              <button
                type="button"
                onClick={fetchVideos}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 transition-colors cursor-pointer shrink-0"
              >
                Thử lại
              </button>
            </div>
          ) : displayedRequests.length === 0 ? (
            <div className="py-6 text-center space-y-2 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              <Film className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Không tìm thấy video phù hợp
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          ) : (
            <div className="max-h-[260px] overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
              {displayedRequests.map((req) => {
                const firstVideo = req.videos[0];
                const totalSeconds = req.videos.reduce(
                  (acc, v) => acc + (v.durationSeconds || 0),
                  0
                );
                const totalMinutes = Math.ceil(totalSeconds / 60);
                const isPrePendingLocked =
                  req.status === "importing" || req.status === "moderating";
                const isSelected = selectedVideoId === req.id;

                return (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => onSelectVideoForLogs(req.id, req.title)}
                    className={`w-full text-left p-2.5 rounded-xl border flex items-start gap-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#5B8267]/12 border-[#5B8267] ring-1 ring-[#5B8267]/40"
                        : "bg-slate-50/60 dark:bg-[#0e161e] border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/60 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                    title={`Xem Processing Log của "${req.title}"`}
                  >
                    {/* Compact Thumbnail */}
                    <div className="relative w-14 h-9 rounded-md overflow-hidden bg-slate-900 shrink-0 border border-slate-200 dark:border-slate-700 mt-0.5">
                      <img
                        src={firstVideo?.thumbnailUrl || FALLBACK_THUMBNAIL}
                        alt={req.title}
                        className={`w-full h-full object-cover ${
                          isPrePendingLocked ? "opacity-60" : ""
                        }`}
                      />
                      {isPrePendingLocked && (
                        <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                          <Lock className="w-3 h-3 text-white/90" />
                        </div>
                      )}
                      <span className="absolute bottom-0.5 right-0.5 px-1 rounded text-[8px] font-mono font-bold bg-black/80 text-white">
                        {totalMinutes}m
                      </span>
                    </div>

                    {/* Compact Title + Date + Owner + Status */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p
                        className={`text-xs font-bold leading-snug line-clamp-1 ${
                          isSelected
                            ? "text-[#5B8267] dark:text-[#86b695]"
                            : "text-slate-800 dark:text-slate-100"
                        }`}
                      >
                        {req.title}
                      </p>

                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {req.createdAt
                              ? new Date(req.createdAt).toLocaleDateString(
                                  "vi-VN"
                                )
                              : "Gần đây"}
                          </span>
                          <span
                            className={`text-[9px] font-semibold px-1.5 py-0.2 rounded-full border shrink-0 ${
                              req.isCuratorUpload
                                ? "bg-[#5B8267]/12 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            {req.isCuratorUpload ? "Curator" : "Learner"}
                          </span>
                        </div>

                        <CuratorVideoStatusBadge
                          status={req.status}
                          size="sm"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact Footer: Refresh + Pagination + Collapse Up */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchVideos}
                disabled={isLoading}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/50 transition-colors cursor-pointer disabled:opacity-40"
                title="Làm mới danh sách video"
              >
                <RotateCw
                  className={`w-3 h-3 ${isLoading ? "animate-spin" : ""}`}
                />
                <span>Làm mới</span>
              </button>
              <span>
                Trang{" "}
                <strong className="font-mono text-slate-700 dark:text-slate-200">
                  {pageNumber}/{totalPages}
                </strong>{" "}
                ({totalCount} video)
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                disabled={!hasPreviousPage}
                className="p-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                title="Trang trước"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setPageNumber((p) => Math.min(totalPages, p + 1))
                }
                disabled={!hasNextPage}
                className="p-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                title="Trang sau"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onCollapse}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/50 font-semibold transition-colors cursor-pointer"
                title="Thu gọn danh sách video lên trên"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Thu gọn</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
