"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  Plus,
  Play,
  Layers,
  Film,
  Sparkles,
  CheckCircle2,
  Trash2,
  X,
  ExternalLink,
  Clock,
  Tv,
  FolderPlus,
  Check,
  ChevronRight,
  ListVideo,
} from "lucide-react";
import { SavedVideo, LearnerSeries } from "@/types/profile";
import { MOCK_SAVED_VIDEOS, MOCK_LEARNER_SERIES } from "@/services/profile-data";

interface SavedVideosAndSeriesProps {
  onToast?: (message: string) => void;
}

export const SavedVideosAndSeries: React.FC<SavedVideosAndSeriesProps> = ({
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<"series" | "saved">("series");
  const [seriesList, setSeriesList] = useState<LearnerSeries[]>(MOCK_LEARNER_SERIES);
  const [savedVideos, setSavedVideos] = useState<SavedVideo[]>(MOCK_SAVED_VIDEOS);

  // Filter for Saved Videos Tab
  const [savedFilter, setSavedFilter] = useState<"all" | "unassigned" | "assigned">("all");

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [assigningVideo, setAssigningVideo] = useState<SavedVideo | null>(null);

  // New Series Form state
  const [newSeriesTitle, setNewSeriesTitle] = useState("");
  const [newSeriesDesc, setNewSeriesDesc] = useState("");
  const [newSeriesTags, setNewSeriesTags] = useState("#Kaiwa, #N3");
  const [newSeriesColor, setNewSeriesColor] = useState<"matcha" | "sky" | "amber">("matcha");
  const [selectedVideoIdsForNewSeries, setSelectedVideoIdsForNewSeries] = useState<string[]>([]);

  // Trigger feedback toast
  const showToast = (msg: string) => {
    if (onToast) {
      onToast(msg);
    }
  };

  // Create Series Handler
  const handleCreateSeries = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSeriesTitle.trim()) return;

    const firstVideo = savedVideos.find((v) =>
      selectedVideoIdsForNewSeries.includes(v.id)
    );
    const coverThumbnail =
      firstVideo?.thumbnail ||
      "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80";

    const newSeriesId = `series-${Date.now()}`;
    const newSeries: LearnerSeries = {
      id: newSeriesId,
      title: newSeriesTitle.trim(),
      description: newSeriesDesc.trim() || "Series học tập tùy chỉnh do học viên tự ghép.",
      coverThumbnail,
      tags: newSeriesTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      createdAt: "Vừa tạo xong",
      videoIds: selectedVideoIdsForNewSeries,
      accentColor: newSeriesColor,
    };

    // Update series in state
    setSeriesList((prev) => [newSeries, ...prev]);

    // Update saved videos to point to this new series
    if (selectedVideoIdsForNewSeries.length > 0) {
      setSavedVideos((prev) =>
        prev.map((v) =>
          selectedVideoIdsForNewSeries.includes(v.id)
            ? { ...v, seriesId: newSeriesId }
            : v
        )
      );
    }

    // Reset & close
    setNewSeriesTitle("");
    setNewSeriesDesc("");
    setSelectedVideoIdsForNewSeries([]);
    setIsCreateModalOpen(false);
    showToast(`Đã tạo series "${newSeries.title}" thành công!`);
  };

  // Assign Video to an Existing Series Handler
  const handleAssignVideoToSeries = (videoId: string, targetSeriesId: string | null) => {
    // Update the video's seriesId
    setSavedVideos((prev) =>
      prev.map((v) => (v.id === videoId ? { ...v, seriesId: targetSeriesId || undefined } : v))
    );

    // Update series videoIds lists
    setSeriesList((prev) =>
      prev.map((s) => {
        if (s.id === targetSeriesId) {
          return {
            ...s,
            videoIds: s.videoIds.includes(videoId)
              ? s.videoIds
              : [...s.videoIds, videoId],
          };
        } else {
          return {
            ...s,
            videoIds: s.videoIds.filter((id) => id !== videoId),
          };
        }
      })
    );

    const targetSeries = seriesList.find((s) => s.id === targetSeriesId);
    showToast(
      targetSeries
        ? `Đã ghép video vào series "${targetSeries.title}"!`
        : "Đã gỡ video khỏi series!"
    );
    setAssigningVideo(null);
  };

  // Remove video from saved videos
  const handleRemoveSavedVideo = (videoId: string) => {
    setSavedVideos((prev) => prev.filter((v) => v.id !== videoId));
    setSeriesList((prev) =>
      prev.map((s) => ({
        ...s,
        videoIds: s.videoIds.filter((id) => id !== videoId),
      }))
    );
    showToast("Đã bỏ lưu video!");
  };

  // Delete an entire series
  const handleDeleteSeries = (seriesId: string) => {
    const sToDelete = seriesList.find((s) => s.id === seriesId);
    setSeriesList((prev) => prev.filter((s) => s.id !== seriesId));
    // Unassign videos from this series
    setSavedVideos((prev) =>
      prev.map((v) => (v.seriesId === seriesId ? { ...v, seriesId: undefined } : v))
    );
    showToast(`Đã xóa series "${sToDelete?.title || ""}"!`);
  };

  // Filtered saved videos
  const filteredSavedVideos = savedVideos.filter((v) => {
    if (savedFilter === "unassigned") return !v.seriesId;
    if (savedFilter === "assigned") return !!v.seriesId;
    return true;
  });

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
      {/* 1. Header with Tab Switcher & "+ Tạo Series" button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400">
            <BookmarkCheck className="w-4 h-4" />
            <span>Bộ sưu tập học tập cá nhân</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
            Video đã lưu & Ghép Series học tập
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
            Lưu lại video yêu thích và tự do gom nhóm thành các series theo chủ đề để học theo lộ trình riêng.
          </p>
        </div>

        {/* Action Buttons: Tabs + Create Series Button */}
        <div className="flex items-center flex-wrap gap-2.5 shrink-0">
          {/* Tabs Pill */}
          <div className="p-1 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center gap-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("series")}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === "series"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              Series của tôi ({seriesList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("saved")}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === "saved"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              Video đã lưu ({savedVideos.length})
            </button>
          </div>

          {/* "+ Tạo Series mới" Button */}
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-xs hover:shadow-md transition-all active:scale-98"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Tạo Series mới</span>
          </button>
        </div>
      </div>

      {/* 2. TAB 1: SERIES CỦA TÔI */}
      {activeTab === "series" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {seriesList.map((series) => {
              const videosInSeries = savedVideos.filter((v) =>
                series.videoIds.includes(v.id)
              );

              const colorAccent =
                series.accentColor === "sky"
                  ? "border-[#2E90D9]/30 hover:border-[#2E90D9] bg-[#2E90D9]/5"
                  : series.accentColor === "amber"
                  ? "border-[#E8A33D]/30 hover:border-[#E8A33D] bg-[#E8A33D]/5"
                  : "border-[#5B8267]/30 hover:border-[#5B8267] bg-[#5B8267]/5";

              const badgeColor =
                series.accentColor === "sky"
                  ? "bg-[#2E90D9]/15 text-[#2E90D9]"
                  : series.accentColor === "amber"
                  ? "bg-[#E8A33D]/15 text-[#E8A33D]"
                  : "bg-[#5B8267]/15 text-[#5B8267]";

              return (
                <div
                  key={series.id}
                  className={`group relative rounded-2xl border transition-all duration-200 bg-white dark:bg-slate-900 p-4 shadow-xs hover:shadow-md flex flex-col justify-between space-y-3.5 ${colorAccent}`}
                >
                  {/* Series Cover & Stacked look */}
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
                    <img
                      src={series.coverThumbnail}
                      alt={series.title}
                      className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                    {/* Series Badge & Video count */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/75 text-white backdrop-blur-xs flex items-center gap-1">
                        <ListVideo className="w-3 h-3 text-emerald-400" />
                        <span>{videosInSeries.length} video</span>
                      </span>
                    </div>

                    {/* Quick Play All Overlay - Links to Dedicated Screen */}
                    <Link
                      href={`/profile/series/${series.id}`}
                      className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <div className="w-11 h-11 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-xl hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </div>
                    </Link>

                    {/* Bottom Info inside image */}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-white text-[11px]">
                      <span className="font-semibold text-white/90">
                        {series.createdAt}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/20 backdrop-blur-xs font-mono text-[10px]">
                        Series tự ghép
                      </span>
                    </div>
                  </div>

                  {/* Series Title & Description */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {series.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${badgeColor}`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <Link
                      href={`/profile/series/${series.id}`}
                      className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-[#5B8267] transition-colors block"
                    >
                      {series.title}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {series.description}
                    </p>
                  </div>

                  {/* Actions Bar - Navigate to Dedicated Full Screen */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                    <Link
                      href={`/profile/series/${series.id}`}
                      className="inline-flex items-center gap-1 font-bold text-[#5B8267] dark:text-emerald-400 hover:underline"
                    >
                      <span>Xem toàn bộ video ({videosInSeries.length})</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDeleteSeries(series.id)}
                      className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                      title="Xóa series này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* "+ Tạo thêm Series" Card */}
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-[#5B8267] dark:hover:border-emerald-500 p-6 flex flex-col items-center justify-center text-center space-y-3 transition-all duration-200 group bg-slate-50/50 dark:bg-slate-800/20 hover:bg-slate-50"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/10 group-hover:bg-[#5B8267] text-[#5B8267] group-hover:text-white flex items-center justify-center transition-colors">
                <FolderPlus className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#5B8267] transition-colors">
                  Tạo thêm Series mới
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[200px]">
                  Ghép các video bạn đã lưu thành playlist học tập riêng biệt
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* 3. TAB 2: TẤT CẢ VIDEO ĐÃ LƯU */}
      {activeTab === "saved" && (
        <div className="space-y-4">
          {/* Sub-filter pills */}
          <div className="flex items-center gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSavedFilter("all")}
              className={`px-3 py-1 rounded-lg transition-all ${
                savedFilter === "all"
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs font-bold"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
              }`}
            >
              Tất cả ({savedVideos.length})
            </button>
            <button
              type="button"
              onClick={() => setSavedFilter("unassigned")}
              className={`px-3 py-1 rounded-lg transition-all ${
                savedFilter === "unassigned"
                  ? "bg-[#E8A33D] text-white shadow-xs font-bold"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
              }`}
            >
              Chưa ghép series ({savedVideos.filter((v) => !v.seriesId).length})
            </button>
            <button
              type="button"
              onClick={() => setSavedFilter("assigned")}
              className={`px-3 py-1 rounded-lg transition-all ${
                savedFilter === "assigned"
                  ? "bg-[#5B8267] text-white shadow-xs font-bold"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
              }`}
            >
              Đã ghép vào series ({savedVideos.filter((v) => !!v.seriesId).length})
            </button>
          </div>

          {/* Videos Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSavedVideos.map((video) => {
              const currentSeries = seriesList.find((s) => s.id === video.seriesId);

              return (
                <div
                  key={video.id}
                  className="group bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 rounded-2xl p-3.5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3"
                >
                  <div>
                    {/* Thumbnail Frame */}
                    <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950 mb-2.5 border border-slate-200/60 dark:border-slate-800">
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />

                      {/* Play Link Overlay */}
                      <Link
                        href={video.videoHref || "/watch/demo"}
                        className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <div className="w-10 h-10 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-lg">
                          <Play className="w-4 h-4 fill-white ml-0.5" />
                        </div>
                      </Link>

                      {/* JLPT Badge */}
                      {video.jlptLevel && (
                        <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#5B8267] text-white shadow-xs">
                          {video.jlptLevel}
                        </span>
                      )}

                      {/* Duration */}
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-black/75 text-white backdrop-blur-xs">
                        {video.duration}
                      </span>
                    </div>

                    {/* Title & Info */}
                    <div className="space-y-1">
                      <Link
                        href={video.videoHref || "/watch/demo"}
                        className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 hover:text-[#5B8267] transition-colors leading-snug"
                      >
                        {video.title}
                      </Link>
                      {video.japaneseTitle && (
                        <p className="text-[11px] text-slate-400 font-japanese line-clamp-1">
                          {video.japaneseTitle}
                        </p>
                      )}
                      <p className="text-[10px] text-slate-400">{video.channelName}</p>
                    </div>
                  </div>

                  {/* Series Status & Assign Button */}
                  <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      {currentSeries ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#5B8267] dark:text-emerald-400 truncate max-w-[170px]">
                          <ListVideo className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{currentSeries.title}</span>
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 font-medium">
                          Chưa ghép series
                        </span>
                      )}

                      <span className="text-slate-400 text-[10px]">{video.savedDate}</span>
                    </div>

                    {/* Actions Row */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setAssigningVideo(video)}
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg border transition-all ${
                          currentSeries
                            ? "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                            : "bg-[#5B8267]/10 hover:bg-[#5B8267] text-[#5B8267] hover:text-white border-[#5B8267]/30"
                        }`}
                      >
                        <Plus className="w-3 h-3" />
                        <span>{currentSeries ? "Đổi Series" : "Ghép vào Series"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveSavedVideo(video.id)}
                        className="text-[11px] text-slate-400 hover:text-rose-500 font-medium transition-colors"
                      >
                        Bỏ lưu
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. MODAL: TẠO SERIES MỚI */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#5B8267]/10 flex items-center justify-center text-[#5B8267]">
                  <FolderPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Tạo Series học tập mới
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ghép các video bạn thích thành chuỗi bài học liền mạch
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateSeries} className="space-y-4 text-xs">
              {/* Series Title */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 dark:text-slate-200">
                  Tên Series <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Luyện Kaiwa giao tiếp N3, Series chữa đề JLPT..."
                  value={newSeriesTitle}
                  onChange={(e) => setNewSeriesTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 dark:text-slate-200">
                  Mục tiêu học tập / Ghi chú
                </label>
                <textarea
                  rows={2}
                  placeholder="Mô tả mục tiêu của series này (ví dụ: Mỗi ngày nghe 1 video luyện shadowing)..."
                  value={newSeriesDesc}
                  onChange={(e) => setNewSeriesDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                />
              </div>

              {/* Tags & Color Accent */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 dark:text-slate-200">
                    Thẻ phân loại (#tag)
                  </label>
                  <input
                    type="text"
                    value={newSeriesTags}
                    onChange={(e) => setNewSeriesTags(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 dark:text-slate-200">
                    Màu nhận diện
                  </label>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setNewSeriesColor("matcha")}
                      className={`w-7 h-7 rounded-full bg-[#5B8267] flex items-center justify-center text-white transition-all ${
                        newSeriesColor === "matcha" ? "ring-2 ring-offset-2 ring-[#5B8267]" : ""
                      }`}
                    >
                      {newSeriesColor === "matcha" && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewSeriesColor("sky")}
                      className={`w-7 h-7 rounded-full bg-[#2E90D9] flex items-center justify-center text-white transition-all ${
                        newSeriesColor === "sky" ? "ring-2 ring-offset-2 ring-[#2E90D9]" : ""
                      }`}
                    >
                      {newSeriesColor === "sky" && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewSeriesColor("amber")}
                      className={`w-7 h-7 rounded-full bg-[#E8A33D] flex items-center justify-center text-white transition-all ${
                        newSeriesColor === "amber" ? "ring-2 ring-offset-2 ring-[#E8A33D]" : ""
                      }`}
                    >
                      {newSeriesColor === "amber" && <Check className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Select Saved Videos to include in this Series */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                  <span>Chọn video đã lưu để ghép vào series này:</span>
                  <span className="text-[#5B8267] font-bold">
                    Đã chọn {selectedVideoIdsForNewSeries.length} video
                  </span>
                </label>

                <div className="max-h-48 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                  {savedVideos.map((video) => {
                    const isSelected = selectedVideoIdsForNewSeries.includes(video.id);

                    return (
                      <div
                        key={video.id}
                        onClick={() => {
                          setSelectedVideoIdsForNewSeries((prev) =>
                            isSelected
                              ? prev.filter((id) => id !== video.id)
                              : [...prev, video.id]
                          );
                        }}
                        className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition-all ${
                          isSelected
                            ? "bg-white dark:bg-slate-700 border border-[#5B8267]/40 shadow-xs"
                            : "hover:bg-slate-100 dark:hover:bg-slate-700/50"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                            isSelected
                              ? "bg-[#5B8267] border-[#5B8267] text-white"
                              : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>

                        <img
                          src={video.thumbnail}
                          alt=""
                          className="w-12 h-8 rounded object-cover shrink-0"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900 dark:text-white line-clamp-1">
                            {video.title}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {video.duration} · {video.channelName}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold shadow-xs transition-all active:scale-98"
                >
                  Tạo Series ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL: GHÉP VIDEO VÀO SERIES */}
      {assigningVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Ghép video vào Series
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                  {assigningVideo.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningVideo(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* List of existing series */}
            <div className="space-y-2 text-xs">
              <label className="font-bold text-slate-700 dark:text-slate-300">
                Chọn Series muốn đưa video này vào:
              </label>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {seriesList.map((series) => {
                  const isCurrent = series.id === assigningVideo.seriesId;

                  return (
                    <button
                      key={series.id}
                      type="button"
                      onClick={() => handleAssignVideoToSeries(assigningVideo.id, series.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                        isCurrent
                          ? "border-[#5B8267] bg-[#5B8267]/10"
                          : "border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-800"
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0 pr-2">
                        <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                          {series.title}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {series.videoIds.length} video trong series
                        </div>
                      </div>

                      {isCurrent ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267] text-white shrink-0">
                          Đang ở series này
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-[#5B8267] shrink-0">
                          Ghép vào đây →
                        </span>
                      )}
                    </button>
                  );
                })}

                {/* Option to unassign */}
                {assigningVideo.seriesId && (
                  <button
                    type="button"
                    onClick={() => handleAssignVideoToSeries(assigningVideo.id, null)}
                    className="w-full py-2.5 text-center text-xs font-semibold text-rose-500 hover:underline"
                  >
                    Gỡ video khỏi series hiện tại
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

