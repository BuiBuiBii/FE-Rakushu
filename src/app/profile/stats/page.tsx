"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  TrendingUp,
  Clock,
  Tv,
  CheckCircle2,
  Play,
  ArrowRight,
  PieChart,
  Film,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import {
  MOCK_USER_PROFILE,
  DEFAULT_TIME_FILTER,
  getFilteredGenreStats,
  MOCK_GENRE_WATCHED_VIDEOS,
} from "@/services/profile-data";
import { TimeFilterOption, GenreWatchedVideo } from "@/types/profile";
import { ProfileTimeFilterPopup } from "@/components/profile/profile-time-filter-popup";

// Color palette config matching DESIGN.md
const GENRE_COLOR_MAP: Record<
  string,
  {
    hex: string;
    bg: string;
    text: string;
    border: string;
    badgeBg: string;
  }
> = {
  matcha: {
    hex: "#5B8267",
    bg: "bg-[#5B8267]",
    text: "text-[#5B8267] dark:text-emerald-400",
    border: "border-[#5B8267]",
    badgeBg: "bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400",
  },
  sky: {
    hex: "#2E90D9",
    bg: "bg-[#2E90D9]",
    text: "text-[#2E90D9] dark:text-sky-400",
    border: "border-[#2E90D9]",
    badgeBg: "bg-[#2E90D9]/10 text-[#2E90D9] dark:text-sky-400",
  },
  amber: {
    hex: "#E8A33D",
    bg: "bg-[#E8A33D]",
    text: "text-[#E8A33D] dark:text-amber-400",
    border: "border-[#E8A33D]",
    badgeBg: "bg-[#E8A33D]/10 text-[#E8A33D] dark:text-amber-400",
  },
  gray: {
    hex: "#4A6B82",
    bg: "bg-[#4A6B82]",
    text: "text-[#4A6B82] dark:text-slate-300",
    border: "border-[#4A6B82]",
    badgeBg: "bg-[#4A6B82]/10 text-[#4A6B82] dark:text-slate-300",
  },
  red: {
    hex: "#DC2626",
    bg: "bg-[#DC2626]",
    text: "text-[#DC2626] dark:text-rose-400",
    border: "border-[#DC2626]",
    badgeBg: "bg-red-500/10 text-red-600 dark:text-rose-400",
  },
};

export default function ProfileStatsPage() {
  const [timeFilter, setTimeFilter] = useState<TimeFilterOption>(DEFAULT_TIME_FILTER);
  const [selectedGenreId, setSelectedGenreId] = useState<string | null>("anime");
  const [hoveredGenreId, setHoveredGenreId] = useState<string | null>(null);

  // Load persisted filter from active session if present
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("rakushu_profile_time_filter");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.scope) {
          setTimeFilter(parsed);
        }
      }
    } catch {
      // Ignore sessionStorage errors
    }
  }, []);

  const handleTimeFilterChange = (newFilter: TimeFilterOption) => {
    setTimeFilter(newFilter);
    try {
      sessionStorage.setItem("rakushu_profile_time_filter", JSON.stringify(newFilter));
    } catch {
      // Ignore
    }
  };

  const filteredData = getFilteredGenreStats(timeFilter);
  const stats = filteredData.stats;
  const totalVideos = stats.reduce((acc, curr) => acc + curr.videoCount, 0);
  const displayHours = filteredData.totalHours;

  const activeGenreId = hoveredGenreId || selectedGenreId;
  const activeGenre = stats.find((g) => g.id === activeGenreId);

  // Watched videos based on selected genre
  const genreVideos: GenreWatchedVideo[] = selectedGenreId
    ? MOCK_GENRE_WATCHED_VIDEOS[selectedGenreId] || []
    : Object.values(MOCK_GENRE_WATCHED_VIDEOS).flat();

  // SVG Donut Chart Math
  const radius = 64;
  const circumference = 2 * Math.PI * radius; // ~402.12
  const strokeWidth = 20;

  let accumulatedPercent = 0;
  const segments = stats.map((genre) => {
    const strokeDash = (genre.percentage / 100) * circumference;
    const strokeOffset = -(accumulatedPercent / 100) * circumference;
    accumulatedPercent += genre.percentage;

    const colors = GENRE_COLOR_MAP[genre.accentColor] || GENRE_COLOR_MAP.matcha;
    const isSelected = selectedGenreId === genre.id;
    const isHovered = hoveredGenreId === genre.id;

    return {
      genre,
      strokeDash,
      strokeOffset,
      colors,
      isSelected,
      isHovered,
    };
  });

  const overallAvgMinutes = Math.round(
    stats.reduce((acc, curr) => acc + curr.timeMinutes, 0) / (totalVideos || 1)
  );

  return (
    <div className="w-full space-y-6 pb-12">
      {/* 1. Top Breadcrumb & Navigation */}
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
            Thống kê Immersion theo thể loại
          </span>
        </div>

        {/* Global Summary Badges */}
        <div className="flex items-center gap-2 text-xs font-semibold shrink-0">
          <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-300 shadow-2xs flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>
              Tổng: <strong className="text-slate-900 dark:text-white">{displayHours} giờ</strong>
            </span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-300 shadow-2xs flex items-center gap-1.5">
            <Tv className="w-3.5 h-3.5 text-[#2E90D9]" />
            <span>
              Tổng: <strong className="text-slate-900 dark:text-white">{totalVideos} video</strong>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Main Page Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Báo cáo chi tiết người học</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          Phân bổ thời gian Immersion & Video đã xem
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
          Dễ dàng theo dõi tỷ trọng thời lượng và xem lại danh sách các video bạn đã học theo từng thể loại yêu thích.
        </p>
      </div>

      {/* 3. Redesigned 2-Column Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Donut Chart + [Filter] + Time & Average Video Watched */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-5">
          {/* Card Header with [Filter] Dropdown at top-right */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#5B8267]/10 flex items-center justify-center text-[#5B8267] dark:text-emerald-400">
                <PieChart className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Tỷ trọng thể loại
              </span>
            </div>

            {/* Time Filter Button at top-right */}
            <ProfileTimeFilterPopup
              currentFilter={timeFilter}
              onFilterChange={handleTimeFilterChange}
              totalImmersionHours={MOCK_USER_PROFILE.totalImmersionHours}
              filteredHours={displayHours}
              totalVideos={totalVideos}
              activeSessionMinutes={filteredData.activeSessionMinutes}
            />
          </div>

          {/* Donut Chart with Center Label */}
          <div className="relative flex flex-col items-center justify-center py-2">
            <div className="relative w-48 h-48 sm:w-52 sm:h-52 flex items-center justify-center">
              <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                {/* Background Ring */}
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800/60"
                  strokeWidth={strokeWidth}
                />

                {/* Interactive Donut Slices */}
                {segments.map((seg) => {
                  const isActive = seg.isSelected || seg.isHovered;
                  return (
                    <circle
                      key={seg.genre.id}
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke={seg.colors.hex}
                      strokeWidth={isActive ? strokeWidth + 4 : strokeWidth}
                      strokeDasharray={`${seg.strokeDash} ${circumference}`}
                      strokeDashoffset={seg.strokeOffset}
                      strokeLinecap="round"
                      className="cursor-pointer transition-all duration-200 hover:opacity-95"
                      onMouseEnter={() => setHoveredGenreId(seg.genre.id)}
                      onMouseLeave={() => setHoveredGenreId(null)}
                      onClick={() =>
                        setSelectedGenreId((prev) =>
                          prev === seg.genre.id ? null : seg.genre.id
                        )
                      }
                    />
                  );
                })}
              </svg>

              {/* Center Donut Hole Content */}
              <div
                className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4"
                style={{ zIndex: 10 }}
              >
                {activeGenre ? (
                  <>
                    <span className="text-[10px] font-bold font-japanese uppercase tracking-wider text-slate-400">
                      {activeGenre.japaneseName.split("・")[0]}
                    </span>
                    <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-none my-0.5">
                      {activeGenre.percentage}%
                    </span>
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate max-w-[120px]">
                      {activeGenre.name}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Tổng thể
                    </span>
                    <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-none my-0.5">
                      100%
                    </span>
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      {displayHours} giờ
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Hint */}
            <p className="text-[11px] text-slate-400 text-center mt-1">
              Chạm hoặc nhấp vào từng phần để lọc video đã xem
            </p>
          </div>

          {/* Interactive Genre Selector Legend Pills */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setSelectedGenreId(null)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                selectedGenreId === null
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              Tất cả
            </button>

            {stats.map((genre) => {
              const colors = GENRE_COLOR_MAP[genre.accentColor] || GENRE_COLOR_MAP.matcha;
              const isSelected = selectedGenreId === genre.id;

              return (
                <button
                  key={genre.id}
                  type="button"
                  onMouseEnter={() => setHoveredGenreId(genre.id)}
                  onMouseLeave={() => setHoveredGenreId(null)}
                  onClick={() =>
                    setSelectedGenreId((prev) => (prev === genre.id ? null : genre.id))
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    isSelected
                      ? `${colors.bg} text-white shadow-xs font-bold scale-102`
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isSelected ? "bg-white" : colors.bg
                    }`}
                  />
                  <span>{genre.name.split("&")[0].trim()}</span>
                  <span className="font-mono text-[11px] opacity-80">
                    {genre.percentage}%
                  </span>
                </button>
              );
            })}
          </div>

          {/* TWO METRIC TILES: Time & Average Video Watched */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            {/* 1. Time */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Thời gian học</span>
              </div>
              <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                {activeGenre ? activeGenre.timeFormatted : `${displayHours} giờ`}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {activeGenre
                  ? `Chiếm ${activeGenre.percentage}% tổng thời lượng`
                  : `Tổng cộng ${filteredData.periodLabel || "thời gian này"}`}
              </p>
            </div>

            {/* 2. Average Video Watched */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <Tv className="w-3.5 h-3.5 text-[#2E90D9]" />
                <span>Thời lượng TB</span>
              </div>
              <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                {activeGenre ? activeGenre.averageDuration : `${overallAvgMinutes} phút/video`}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {activeGenre
                  ? `Đã xem: ${activeGenre.videoCount} video`
                  : `Tổng: ${totalVideos} video đã xem`}
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Show Video Watched based on genre */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          {/* Header for Watched Videos by Genre */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Film className="w-4 h-4 text-[#5B8267]" />
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">
                  Video đã xem theo thể loại
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedGenreId ? (
                  <span>
                    Đang hiển thị thể loại:{" "}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {activeGenre?.name}
                    </strong>{" "}
                    ({genreVideos.length} video)
                  </span>
                ) : (
                  <span>Hiển thị tất cả video đã xem ({genreVideos.length} video)</span>
                )}
              </p>
            </div>

            {/* Quick Explore Library Link */}
            <Link
              href="/video_library"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#5B8267] dark:text-emerald-400 hover:underline shrink-0"
            >
              <span>Kho video</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Videos Grid */}
          {genreVideos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {genreVideos.map((video) => {
                const isCompleted = video.isCompleted || (video.progressPercent ?? 0) >= 100;

                return (
                  <Link
                    key={video.id}
                    href={video.videoHref || "/watch/demo"}
                    className="group bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800/80 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl p-3 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-2.5"
                  >
                    <div>
                      {/* Video Thumbnail Frame */}
                      <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-slate-950 mb-2 border border-slate-200/60 dark:border-slate-800">
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />

                        {/* Play overlay on hover */}
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-9 h-9 rounded-full bg-[#5B8267] text-white flex items-center justify-center shadow-lg">
                            <Play className="w-4 h-4 fill-white ml-0.5" />
                          </div>
                        </div>

                        {/* JLPT Tag */}
                        {video.jlptLevel && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#5B8267] text-white shadow-xs">
                            {video.jlptLevel}
                          </span>
                        )}

                        {/* Duration badge */}
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-black/75 text-white backdrop-blur-xs">
                          {video.duration}
                        </span>
                      </div>

                      {/* Video Title & Subtitle */}
                      <div className="space-y-1">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors leading-snug">
                          {video.title}
                        </h4>
                        {video.japaneseTitle && (
                          <p className="text-[11px] text-slate-400 font-japanese line-clamp-1">
                            {video.japaneseTitle}
                          </p>
                        )}
                        {video.channelName && (
                          <p className="text-[10px] text-slate-400 font-medium">
                            {video.channelName}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Progress Bar & Status Footer */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#5B8267] dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Đã hoàn thành</span>
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            Tiến độ:{" "}
                            <strong className="text-slate-800 dark:text-slate-200">
                              {video.progressPercent || 0}%
                            </strong>
                          </span>
                        )}

                        {video.lastWatched && (
                          <span className="text-slate-400 text-[10px]">
                            {video.lastWatched}
                          </span>
                        )}
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isCompleted ? "bg-[#5B8267]" : "bg-[#2E90D9]"
                          }`}
                          style={{
                            width: `${isCompleted ? 100 : video.progressPercent || 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="py-12 px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
              <Tv className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Chưa có video nào đã xem trong thể loại này
              </p>
              <Link
                href="/video_library"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#5B8267] hover:underline"
              >
                <span>Khám phá video thể loại này ngay</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
