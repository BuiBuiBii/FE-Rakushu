"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Play,
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  ListVideo,
  Clock,
  Tv,
  CheckCircle2,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Layers,
  Check,
  FolderPlus,
  BookmarkCheck,
  Share2,
} from "lucide-react";
import {
  MOCK_LEARNER_SERIES,
  MOCK_SAVED_VIDEOS,
} from "@/services/profile-data";
import { LearnerSeries, SavedVideo } from "@/types/profile";

export default function SeriesDetailPage() {
  const params = useParams();
  const router = useRouter();
  const seriesId = params.id as string;

  const [seriesList, setSeriesList] = useState<LearnerSeries[]>(MOCK_LEARNER_SERIES);
  const [savedVideos, setSavedVideos] = useState<SavedVideo[]>(MOCK_SAVED_VIDEOS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Pagination state: 5 videos per page with Prev & Next
  const [currentPage, setCurrentPage] = useState(1);
  const VIDEOS_PER_PAGE = 5;

  // Reset to page 1 if series changes
  useEffect(() => {
    setCurrentPage(1);
  }, [seriesId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const currentSeries = seriesList.find((s) => s.id === seriesId) || seriesList[0];

  // Videos belonging to this series
  const seriesVideos = currentSeries
    ? savedVideos.filter((v) => currentSeries.videoIds.includes(v.id))
    : [];

  // Videos available to add (not in this series)
  const availableToAddVideos = currentSeries
    ? savedVideos.filter((v) => !currentSeries.videoIds.includes(v.id))
    : [];

  // Pagination calculation: 5 videos per page
  const totalPages = Math.ceil(seriesVideos.length / VIDEOS_PER_PAGE) || 1;
  const safePage = Math.min(Math.max(currentPage, 1), totalPages);
  const paginatedVideos = seriesVideos.slice(
    (safePage - 1) * VIDEOS_PER_PAGE,
    safePage * VIDEOS_PER_PAGE
  );

  // Calculate total duration in mm:ss format
  const calculateTotalDuration = () => {
    let totalSeconds = 0;
    seriesVideos.forEach((v) => {
      const parts = v.duration.split(":").map(Number);
      if (parts.length === 2) {
        totalSeconds += parts[0] * 60 + parts[1];
      }
    });
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins} phút ${secs > 0 ? `${secs} giây` : ""}`;
  };

  // Add video to this series
  const handleAddVideoToSeries = (videoId: string) => {
    if (!currentSeries) return;

    setSeriesList((prev) =>
      prev.map((s) =>
        s.id === currentSeries.id
          ? { ...s, videoIds: [...s.videoIds, videoId] }
          : s
      )
    );

    setSavedVideos((prev) =>
      prev.map((v) => (v.id === videoId ? { ...v, seriesId: currentSeries.id } : v))
    );

    const video = savedVideos.find((v) => v.id === videoId);
    showToast(`Đã thêm "${video?.title.slice(0, 30)}..." vào series!`);
  };

  // Remove video from this series
  const handleRemoveVideoFromSeries = (videoId: string) => {
    if (!currentSeries) return;

    setSeriesList((prev) =>
      prev.map((s) =>
        s.id === currentSeries.id
          ? { ...s, videoIds: s.videoIds.filter((id) => id !== videoId) }
          : s
      )
    );

    setSavedVideos((prev) =>
      prev.map((v) => (v.id === videoId ? { ...v, seriesId: undefined } : v))
    );

    showToast("Đã gỡ video khỏi series này!");
  };

  // Move video up or down in series
  const handleMoveVideo = (index: number, direction: "up" | "down") => {
    if (!currentSeries) return;
    const newVideoIds = [...currentSeries.videoIds];
    const targetIndex = direction === "up" ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= newVideoIds.length) return;

    const temp = newVideoIds[index];
    newVideoIds[index] = newVideoIds[targetIndex];
    newVideoIds[targetIndex] = temp;

    setSeriesList((prev) =>
      prev.map((s) =>
        s.id === currentSeries.id ? { ...s, videoIds: newVideoIds } : s
      )
    );
    showToast("Đã cập nhật thứ tự phát bài học!");
  };

  if (!currentSeries) {
    return (
      <div className="w-full py-16 text-center space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Không tìm thấy series này
        </h2>
        <Link
          href="/profile"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại Hồ sơ</span>
        </Link>
      </div>
    );
  }

  const badgeColor =
    currentSeries.accentColor === "sky"
      ? "bg-[#2E90D9]/15 text-[#2E90D9]"
      : currentSeries.accentColor === "amber"
      ? "bg-[#E8A33D]/15 text-[#E8A33D]"
      : "bg-[#5B8267]/15 text-[#5B8267]";

  return (
    <div className="w-full space-y-6 pb-16">
      {/* 1. Top Breadcrumb & Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 font-bold text-[#5B8267] dark:text-emerald-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Hồ sơ</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Series học tập
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]">
            {currentSeries.title}
          </span>
        </div>

        {/* Series Quick Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          <span className="text-slate-400 text-[11px] font-medium shrink-0">
            Chuyển series:
          </span>
          {seriesList.map((s) => (
            <Link
              key={s.id}
              href={`/profile/series/${s.id}`}
              className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                s.id === currentSeries.id
                  ? "bg-[#5B8267] text-white shadow-xs font-bold"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 border border-slate-200 dark:border-slate-700"
              }`}
            >
              {s.title.split("&")[0].trim()}
            </Link>
          ))}
        </div>
      </div>

      {/* 2. Hero Series Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 text-white p-6 sm:p-8 shadow-lg border border-slate-800">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-6 justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* Big Series Cover */}
            <div className="relative w-36 h-24 sm:w-48 sm:h-32 rounded-2xl overflow-hidden shadow-2xl shrink-0 border-2 border-white/10 bg-slate-950">
              <img
                src={currentSeries.coverThumbnail}
                alt={currentSeries.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-2 left-2 flex items-center gap-1 text-[11px] font-mono text-white/90">
                <ListVideo className="w-3.5 h-3.5 text-emerald-400" />
                <span>{seriesVideos.length} video</span>
              </div>
            </div>

            {/* Info */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Series tự tạo
                </span>
                {currentSeries.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white/10 text-white/90"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {currentSeries.title}
              </h1>

              <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                {currentSeries.description}
              </p>

              {/* Stats row */}
              <div className="flex items-center gap-4 text-xs text-slate-300 pt-1">
                <span className="flex items-center gap-1.5 font-medium">
                  <Tv className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{seriesVideos.length} video bài học</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5 font-medium">
                  <Clock className="w-3.5 h-3.5 text-sky-400" />
                  <span>{calculateTotalDuration()}</span>
                </span>
                <span>•</span>
                <span className="text-slate-400 text-[11px]">
                  Tạo {currentSeries.createdAt}
                </span>
              </div>
            </div>
          </div>

          {/* Action Button: Phát toàn bộ Series */}
          <div className="shrink-0 flex items-center gap-3 w-full md:w-auto">
            <Link
              href={seriesVideos[0]?.videoHref || "/watch/demo"}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-xs sm:text-sm shadow-xl hover:scale-102 transition-all active:scale-98"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Bắt đầu học toàn bộ Series</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Full List of Videos in Series with 5-Videos-Per-Page Pagination */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <ListVideo className="w-4 h-4 text-[#5B8267]" />
              <span>Danh sách video trong Series ({seriesVideos.length})</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mỗi trang hiển thị tối đa 5 video theo thứ tự học tập
            </p>
          </div>

          <span className="text-xs font-semibold text-slate-400">
            Tổng thời lượng: {calculateTotalDuration()}
          </span>
        </div>

        {/* Paginated Video Items */}
        {paginatedVideos.length > 0 ? (
          <div className="space-y-3">
            {paginatedVideos.map((video, idx) => {
              const globalIndex = (safePage - 1) * VIDEOS_PER_PAGE + idx;

              return (
                <div
                  key={video.id}
                  className="group flex flex-col md:flex-row md:items-center justify-between p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-2xs hover:shadow-md transition-all gap-4"
                >
                  {/* Left: Episode Badge + Thumbnail + Details */}
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    {/* Episode Number Badge (1, 2, 3...) */}
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 shadow-xs flex items-center justify-center shrink-0 font-bold text-sm sm:text-base text-slate-800 dark:text-slate-100">
                      {globalIndex + 1}
                    </div>

                    {/* Thumbnail with overlay */}
                    <div className="relative w-36 sm:w-44 aspect-video rounded-xl overflow-hidden shrink-0 bg-slate-950 border border-slate-200/60 dark:border-slate-800">
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />

                      <Link
                        href={video.videoHref || "/watch/demo"}
                        className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <div className="w-10 h-10 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-lg">
                          <Play className="w-4 h-4 fill-white ml-0.5" />
                        </div>
                      </Link>

                      {video.jlptLevel && (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#5B8267] text-white shadow-xs">
                          {video.jlptLevel}
                        </span>
                      )}

                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-black/80 text-white backdrop-blur-xs">
                        {video.duration}
                      </span>
                    </div>

                    {/* Video Details */}
                    <div className="space-y-1 min-w-0 flex-1 pr-2">
                      <Link
                        href={video.videoHref || "/watch/demo"}
                        className="text-sm sm:text-base font-bold text-slate-900 dark:text-white hover:text-[#5B8267] transition-colors leading-snug block"
                      >
                        {video.title}
                      </Link>

                      {video.japaneseTitle && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-japanese">
                          {video.japaneseTitle}
                        </p>
                      )}

                      <div className="flex items-center gap-3 text-xs text-slate-400 pt-0.5">
                        <span>{video.channelName}</span>
                        <span>•</span>
                        <span>Đã lưu {video.savedDate}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center justify-between md:justify-end gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                    {/* Re-order Up/Down */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={globalIndex === 0}
                        onClick={() => handleMoveVideo(globalIndex, "up")}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-600 dark:text-slate-300"
                        title="Chuyển lên tập trước"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={globalIndex === seriesVideos.length - 1}
                        onClick={() => handleMoveVideo(globalIndex, "down")}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-600 dark:text-slate-300"
                        title="Chuyển xuống tập sau"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Remove from series */}
                    <button
                      type="button"
                      onClick={() => handleRemoveVideoFromSeries(video.id)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-slate-400 hover:text-rose-500 transition-colors"
                      title="Gỡ khỏi series này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 px-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
            <Tv className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Series này hiện chưa có video nào
            </p>
          </div>
        )}

        {/* PAGINATION CONTROLS: Prev & Next buttons, 5 videos per page */}
        {totalPages > 1 && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            {/* Range Summary */}
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              Hiển thị {(safePage - 1) * VIDEOS_PER_PAGE + 1} -{" "}
              {Math.min(safePage * VIDEOS_PER_PAGE, seriesVideos.length)} trong tổng số{" "}
              <strong className="text-slate-800 dark:text-slate-200 font-bold">
                {seriesVideos.length}
              </strong>{" "}
              video (Trang {safePage}/{totalPages})
            </span>

            {/* Prev / Page Numbers / Next Buttons */}
            <div className="flex items-center gap-1.5">
              {/* Prev Button */}
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 font-bold transition-all shadow-2xs"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Trang trước</span>
              </button>

              {/* Page Number Buttons */}
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-xl text-xs font-bold transition-all ${
                      page === safePage
                        ? "bg-[#5B8267] text-white shadow-xs scale-105"
                        : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              {/* Next Button */}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 font-bold transition-all shadow-2xs"
              >
                <span>Trang sau</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Transient Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

