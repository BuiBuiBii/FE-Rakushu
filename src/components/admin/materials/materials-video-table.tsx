"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import {
  Search,
  Filter,
  Film,
  FolderKanban,
  Tag,
  Eye,
  Sparkles,
  Lock,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Clock,
  HardDrive,
  User,
  ShieldCheck,
  Video as VideoIcon,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ExternalLink,
} from "lucide-react";
import { LearnerVideoItem } from "@/types/video-api";
import { SeriesResponse } from "@/types/series";
import { ContentCategoryResponse } from "@/types/content-category";
import {
  normalizeVideoStatus,
  getVideoStatusConfig,
  normalizeSourceType,
  getSourceTypeLabel,
  formatVideoFileSize,
  formatDisplayDate,
  parseDurationToSeconds,
  formatSecondsToTime,
} from "@/services/admin-materials.service";
import { VideoPreviewModal } from "./materials-video-preview-modal";
import {
  PromoteVideoModal,
  AssignSeriesCategoryModal,
  ArchiveVideoModal,
} from "./materials-video-modals";
import { cn } from "@/lib/utils";

interface MaterialsVideoTableProps {
  videos: LearnerVideoItem[];
  seriesList: SeriesResponse[];
  categoriesList: ContentCategoryResponse[];
  isLoading: boolean;
  onRefreshVideos: () => Promise<void>;
}

export function MaterialsVideoTable({
  videos,
  seriesList,
  categoriesList,
  isLoading,
  onRefreshVideos,
}: MaterialsVideoTableProps) {
  // Multi-dimensional filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("ALL");
  const [selectedSourceType, setSelectedSourceType] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Modals state
  const [previewingVideo, setPreviewingVideo] = useState<LearnerVideoItem | null>(null);
  const [promotingVideo, setPromotingVideo] = useState<LearnerVideoItem | null>(null);
  const [assigningVideo, setAssigningVideo] = useState<LearnerVideoItem | null>(null);
  const [archivingVideo, setArchivingVideo] = useState<LearnerVideoItem | null>(null);

  // Filter logic
  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      // 1. Search filter (title or slug)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const titleMatch = (video.title || "").toLowerCase().includes(q);
        const slugMatch = (video.slug || "").toLowerCase().includes(q);
        if (!titleMatch && !slugMatch) return false;
      }

      // 2. Category filter
      if (selectedCategoryId !== "ALL") {
        const catId = video.contentCategory?.id || (video as any).contentCategoryId;
        if (catId !== selectedCategoryId) return false;
      }

      // 3. Source filter
      if (selectedSourceType !== "ALL") {
        const src = normalizeSourceType(video.sourceType);
        if (src !== selectedSourceType) return false;
      }

      // 4. Status filter
      if (selectedStatus !== "ALL") {
        const st = normalizeVideoStatus(video.status);
        if (st !== selectedStatus) return false;
      }

      return true;
    });
  }, [videos, searchQuery, selectedCategoryId, selectedSourceType, selectedStatus]);

  // Pagination slice
  const totalPages = Math.max(1, Math.ceil(filteredVideos.length / pageSize));
  const paginatedVideos = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredVideos.slice(start, start + pageSize);
  }, [filteredVideos, currentPage, pageSize]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategoryId("ALL");
    setSelectedSourceType("ALL");
    setSelectedStatus("ALL");
    setCurrentPage(1);
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedCategoryId !== "ALL" ||
    selectedSourceType !== "ALL" ||
    selectedStatus !== "ALL";

  return (
    <div className="bg-white dark:bg-[#151f28] border border-slate-100 dark:border-slate-800/80 rounded-3xl p-5 sm:p-6 shadow-sm">
      {/* Title & Stats Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <span>Danh sách toàn bộ video bài học</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Xem trước video, duyệt phụ đề, phân loại chủ đề và ẩn bài giảng khi cần
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span className="px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
            Tổng: <strong className="text-slate-900 dark:text-white">{filteredVideos.length}</strong> video
          </span>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 mb-5">
        {/* Search Input */}
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm theo tên bài giảng hoặc đường dẫn slug..."
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>

        {/* Filter Category */}
        <div className="lg:col-span-3">
          <select
            value={selectedCategoryId}
            onChange={(e) => {
              setSelectedCategoryId(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">Tất cả chủ đề</option>
            {categoriesList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>

        {/* Filter Source */}
        <div className="lg:col-span-2">
          <select
            value={selectedSourceType}
            onChange={(e) => {
              setSelectedSourceType(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">Tất cả nguồn đăng</option>
            <option value="Curated">Web biên soạn chuẩn</option>
            <option value="UploadedByLearner">Học viên tải lên</option>
            <option value="ImportedFromExternal">Nhập từ nguồn ngoài</option>
            <option value="Unknown">Chưa rõ nguồn</option>
          </select>
        </div>

        {/* Filter Status */}
        <div className="lg:col-span-2">
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">Tất cả tình trạng</option>
            <option value="Draft">Bản nháp</option>
            <option value="Ready">Sẵn sàng học</option>
            <option value="Reviewing">Đang duyệt phụ đề</option>
            <option value="Processing">Đang chạy AI</option>
            <option value="Pending">Chờ duyệt video</option>
            <option value="Importing">Đang nhập video</option>
            <option value="Moderating">Kiểm duyệt tự động</option>
            <option value="Rejected">Đã từ chối</option>
            <option value="Failed">Lỗi xử lý</option>
            <option value="Archived">Đã lưu trữ / ẩn</option>
            <option value="Unknown">Trạng thái khác</option>
          </select>
        </div>

        {/* Reset Filter Button */}
        <div className="lg:col-span-1 flex items-center justify-end">
          <button
            type="button"
            onClick={handleResetFilters}
            disabled={!hasActiveFilters}
            className="w-full py-2 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1"
            title="Đặt lại bộ lọc về mặc định"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Đặt lại</span>
          </button>
        </div>
      </div>

      {/* MASTER DATA TABLE */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/70 dark:bg-[#0e161e]/60 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
              <th className="py-3 px-3.5 w-24">Ảnh bài học</th>
              <th className="py-3 px-4 min-w-[200px]">Tên bài giảng & Tuyển tập</th>
              <th className="py-3 px-3.5 w-32">Chủ đề</th>
              <th className="py-3 px-3.5 w-36">Nguồn đăng</th>
              <th className="py-3 px-3.5 w-32">Thời lượng & Dung lượng</th>
              <th className="py-3 px-3.5 w-32 text-center">Tình trạng kiểm duyệt</th>
              <th className="py-3 px-3.5 w-28 text-center">Ngày tạo</th>
              <th className="py-3 px-4 w-32 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
            {isLoading ? (
              [1, 2, 3, 4, 5].map((i) => (
                <tr key={i} className="animate-pulse">
                  <td className="py-3 px-3.5">
                    <div className="w-20 h-12 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                  </td>
                  <td className="py-3 px-4 space-y-1.5">
                    <div className="w-48 h-3.5 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="w-24 h-3 bg-slate-100 dark:bg-slate-800/60 rounded" />
                  </td>
                  <td className="py-3 px-3.5">
                    <div className="w-20 h-5 bg-slate-200 dark:bg-slate-800 rounded" />
                  </td>
                  <td className="py-3 px-3.5">
                    <div className="w-24 h-5 bg-slate-200 dark:bg-slate-800 rounded" />
                  </td>
                  <td className="py-3 px-3.5">
                    <div className="w-20 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    <div className="w-16 h-5 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    <div className="w-16 h-4 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="w-20 h-7 bg-slate-200 dark:bg-slate-800 rounded ml-auto" />
                  </td>
                </tr>
              ))
            ) : paginatedVideos.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-14 text-center text-slate-400">
                  <Film className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Không tìm thấy học liệu nào phù hợp với bộ lọc hiện tại.
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Thử tìm kiếm với từ khóa khác hoặc bấm nút "Reset" để xóa toàn bộ điều kiện lọc.
                  </p>
                </td>
              </tr>
            ) : (
              paginatedVideos.map((video) => {
                const normStatus = normalizeVideoStatus(video.status);
                const statusConfig = getVideoStatusConfig(normStatus);
                const normSource = normalizeSourceType(video.sourceType);
                const sourceConfig = getSourceTypeLabel(normSource);

                const durationSec = parseDurationToSeconds(video.duration);
                const formattedDuration = formatSecondsToTime(durationSec);

                // File size calculation
                const assetBytes = video.mediaAssets?.reduce(
                  (sum: number, a: any) => sum + (a.fileSizeBytes || a.fileSize || 0),
                  0
                );
                const formattedFileSize = formatVideoFileSize(assetBytes);

                // Category theme color
                const catThemeColor = video.contentCategory?.themeColor || "#5B8267";

                const isCurated = normSource === "Curated";
                const isArchived = normStatus === "Archived";

                return (
                  <tr
                    key={video.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Thumbnail */}
                    <td className="py-2.5 px-3.5">
                      <div className="relative w-20 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0 group">
                        {video.thumbnail ? (
                          <img
                            src={video.thumbnail}
                            alt={video.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <Film className="w-5 h-5 text-slate-400" />
                        )}

                        {/* Duration badge on thumbnail */}
                        <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded text-[9px] font-mono font-semibold bg-black/80 text-white leading-none">
                          {formattedDuration}
                        </span>
                      </div>
                    </td>

                    {/* Title & Series */}
                    <td className="py-2.5 px-4 max-w-sm">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                        {video.title}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                        {video.series ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#5B8267]/12 text-[#3d654a] border border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45">
                            <FolderKanban className="w-2.5 h-2.5" />
                            <span className="truncate max-w-[140px]">{video.series.name}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 italic">
                            Chưa gán Series
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                          /{video.slug}
                        </span>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-2.5 px-3.5">
                      {video.contentCategory ? (
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border"
                          style={{
                            backgroundColor: `${catThemeColor}15`,
                            borderColor: `${catThemeColor}40`,
                            color: catThemeColor,
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: catThemeColor }}
                          />
                          <span className="truncate max-w-[100px]">
                            {video.contentCategory.name}
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px] italic">Chưa phân loại</span>
                      )}
                    </td>

                    {/* Source & Creator */}
                    <td className="py-2.5 px-3.5">
                      <div className="flex flex-col gap-0.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold border w-fit",
                            sourceConfig.badgeClass
                          )}
                        >
                          <span>{sourceConfig.label}</span>
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                          <User className="w-2.5 h-2.5 text-slate-400" />
                          <span>
                            {video.learner?.fullName ||
                              video.learner?.email ||
                              (isCurated ? "Hệ thống" : "Học viên")}
                          </span>
                        </span>
                      </div>
                    </td>

                    {/* Duration & Size */}
                    <td className="py-2.5 px-3.5 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                      <div>{formattedDuration}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        <HardDrive className="w-2.5 h-2.5" />
                        <span>{formattedFileSize}</span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-2.5 px-3.5 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border",
                          statusConfig.badgeClass
                        )}
                      >
                        {statusConfig.isProcessing && (
                          <Loader2 className="w-3 h-3 animate-spin text-amber-500" />
                        )}
                        <span>{statusConfig.label}</span>
                      </span>
                    </td>

                    {/* Created Date */}
                    <td className="py-2.5 px-3.5 text-center text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                      {formatDisplayDate(video.createdAt)}
                    </td>

                    {/* Actions Menu */}
                    <td className="py-2.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* 👁️ Preview button */}
                        <button
                          type="button"
                          onClick={() => setPreviewingVideo(video)}
                          className="p-1.5 rounded-xl bg-slate-100 hover:bg-[#5B8267] dark:bg-slate-800 dark:hover:bg-[#5B8267] text-slate-700 hover:text-white dark:text-slate-300 dark:hover:text-white transition-colors cursor-pointer"
                          title="Xem thử video kèm phụ đề tương tác"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* 🌟 Promote button (if not curated) */}
                        {!isCurated && (
                          <button
                            type="button"
                            onClick={() => setPromotingVideo(video)}
                            className="p-1.5 rounded-xl bg-amber-50 hover:bg-amber-600 dark:bg-amber-950/60 dark:hover:bg-amber-600 text-amber-700 hover:text-white dark:text-amber-300 dark:hover:text-white transition-colors cursor-pointer"
                            title="Nâng cấp thành Video Hệ thống (Curated)"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* 📂 Assign Series / Category */}
                        <button
                          type="button"
                          onClick={() => setAssigningVideo(video)}
                          className="p-1.5 rounded-xl bg-slate-100 hover:bg-[#4a6b54] dark:bg-slate-800 dark:hover:bg-[#6b9678] text-slate-700 hover:text-white dark:text-slate-300 dark:hover:text-white transition-colors cursor-pointer"
                          title="Gán Series / Đổi Thể loại"
                        >
                          <FolderKanban className="w-3.5 h-3.5" />
                        </button>

                        {/* 🔒 Archive / Soft delete (if not already archived) */}
                        {!isArchived && (
                          <button
                            type="button"
                            onClick={() => setArchivingVideo(video)}
                            className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 dark:bg-rose-950/60 dark:hover:bg-rose-600 text-rose-700 hover:text-white dark:text-rose-300 dark:hover:text-white transition-colors cursor-pointer"
                            title="Khóa / Gỡ bỏ học liệu (Archive)"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-3 gap-2">
          <div>
            Hiển thị {paginatedVideos.length} / {filteredVideos.length} video (Trang {currentPage} / {totalPages})
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-medium">
              Trang {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* MODALS */}
      {previewingVideo && (
        <VideoPreviewModal
          video={previewingVideo}
          isOpen={!!previewingVideo}
          onClose={() => setPreviewingVideo(null)}
        />
      )}

      {promotingVideo && (
        <PromoteVideoModal
          video={promotingVideo}
          isOpen={!!promotingVideo}
          onClose={() => setPromotingVideo(null)}
          onSuccess={onRefreshVideos}
        />
      )}

      {assigningVideo && (
        <AssignSeriesCategoryModal
          video={assigningVideo}
          seriesList={seriesList}
          categoriesList={categoriesList}
          isOpen={!!assigningVideo}
          onClose={() => setAssigningVideo(null)}
          onSuccess={onRefreshVideos}
        />
      )}

      {archivingVideo && (
        <ArchiveVideoModal
          video={archivingVideo}
          isOpen={!!archivingVideo}
          onClose={() => setArchivingVideo(null)}
          onSuccess={onRefreshVideos}
        />
      )}
    </div>
  );
}
