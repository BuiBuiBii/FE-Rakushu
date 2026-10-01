"use client";

import React, { useState } from "react";
import {
  TrendingUp,
  Clock,
  Tv,
  Sparkles,
  BarChart3,
  Calendar,
  CheckCircle2,
  Flame,
  Award,
} from "lucide-react";
import { GenreWatchStat, TimeFilterOption } from "@/types/profile";
import { ProfileTimeFilterPopup } from "./profile-time-filter-popup";

interface GenreWatchStatisticsProps {
  stats: GenreWatchStat[];
  totalImmersionHours: number;
  currentFilter?: TimeFilterOption;
  onFilterChange?: (filter: TimeFilterOption) => void;
  periodLabel?: string;
  filteredHours?: number;
  allTimeHours?: number;
  activeSessionMinutes?: number;
}

export const GenreWatchStatistics: React.FC<GenreWatchStatisticsProps> = ({
  stats,
  totalImmersionHours,
  currentFilter,
  onFilterChange,
  periodLabel,
  filteredHours,
  allTimeHours = 124,
  activeSessionMinutes = 45,
}) => {
  const [selectedGenreId, setSelectedGenreId] = useState<string | null>(null);

  // Compute total videos
  const totalVideos = stats.reduce((acc, curr) => acc + curr.videoCount, 0);
  const displayHours = filteredHours ?? totalImmersionHours;

  return (
    <section className="space-y-4">
      {/* 1. Section Header & Overall Summary Badges */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Phân tích thời lượng Immersion</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
            Phân bổ thời gian Immersion theo thể loại
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
            Thống kê chi tiết số lượng video đã xem và thời gian học thực tế {periodLabel ? `cho ${periodLabel}` : "dựa trên thời lượng video"}.
          </p>
        </div>

        {/* Overview KPI Badges + Time Filter */}
        <div className="flex items-center flex-wrap gap-2 text-xs font-semibold shrink-0">
          {/* Time Filter Popup Button */}
          {currentFilter && onFilterChange && (
            <ProfileTimeFilterPopup
              currentFilter={currentFilter}
              onFilterChange={onFilterChange}
              totalImmersionHours={allTimeHours}
              filteredHours={displayHours}
              totalVideos={totalVideos}
              activeSessionMinutes={activeSessionMinutes}
            />
          )}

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

      {/* 2. Interactive Segmented Progress Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
            <BarChart3 className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Tỷ trọng thời lượng học theo thể loại</span>
          </div>
          <span className="text-[11px] font-medium text-slate-400">
            Dựa trên {displayHours} giờ học thực tế {periodLabel ? `(${periodLabel})` : ""}
          </span>
        </div>

        {/* Segmented Timeline Bar */}
        <div className="w-full h-3.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex shadow-inner">
          {stats.map((genre) => {
            const colorClass =
              genre.accentColor === "matcha"
                ? "bg-[#5B8267]"
                : genre.accentColor === "sky"
                ? "bg-[#2E90D9]"
                : genre.accentColor === "amber"
                ? "bg-[#E8A33D]"
                : genre.accentColor === "gray"
                ? "bg-[#4A6B82]"
                : "bg-[#DC2626]";

            const isHovered = selectedGenreId === genre.id;

            return (
              <div
                key={genre.id}
                onMouseEnter={() => setSelectedGenreId(genre.id)}
                onMouseLeave={() => setSelectedGenreId(null)}
                style={{ width: `${genre.percentage}%` }}
                className={`${colorClass} ${
                  isHovered ? "brightness-110 ring-2 ring-white/50" : ""
                } transition-all duration-200 cursor-pointer relative`}
                title={`${genre.name}: ${genre.timeFormatted} (${genre.percentage}%) - ${genre.videoCount} video`}
              />
            );
          })}
        </div>

        {/* Segment Legend with Time & Percentage */}
        <div className="flex items-center flex-wrap gap-x-5 gap-y-2 text-xs pt-1 border-t border-slate-100 dark:border-slate-800/80">
          {stats.map((genre) => {
            const dotClass =
              genre.accentColor === "matcha"
                ? "bg-[#5B8267]"
                : genre.accentColor === "sky"
                ? "bg-[#2E90D9]"
                : genre.accentColor === "amber"
                ? "bg-[#E8A33D]"
                : genre.accentColor === "gray"
                ? "bg-[#4A6B82]"
                : "bg-[#DC2626]";

            const isHighlighted = selectedGenreId === genre.id;

            return (
              <button
                key={genre.id}
                type="button"
                onMouseEnter={() => setSelectedGenreId(genre.id)}
                onMouseLeave={() => setSelectedGenreId(null)}
                onClick={() =>
                  setSelectedGenreId((prev) => (prev === genre.id ? null : genre.id))
                }
                className={`flex items-center gap-2 font-medium transition-all text-left ${
                  isHighlighted
                    ? "scale-105 font-bold text-slate-900 dark:text-white"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${dotClass} shrink-0`} />
                <span>{genre.name}</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">
                  {genre.percentage}%
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  ({genre.timeFormatted})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Detailed Information Cards for Each Genre Watched */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {stats.map((genre) => {
          const isHighlighted = selectedGenreId === genre.id;

          const borderAccent =
            genre.accentColor === "matcha"
              ? "border-[#5B8267]"
              : genre.accentColor === "sky"
              ? "border-[#2E90D9]"
              : genre.accentColor === "amber"
              ? "border-[#E8A33D]"
              : genre.accentColor === "gray"
              ? "border-[#4A6B82]"
              : "border-[#DC2626]";

          const bgBadge =
            genre.accentColor === "matcha"
              ? "bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400"
              : genre.accentColor === "sky"
              ? "bg-[#2E90D9]/10 text-[#2E90D9] dark:text-sky-400"
              : genre.accentColor === "amber"
              ? "bg-[#E8A33D]/10 text-[#E8A33D] dark:text-amber-400"
              : genre.accentColor === "gray"
              ? "bg-[#4A6B82]/10 text-[#4A6B82] dark:text-slate-300"
              : "bg-red-500/10 text-red-600 dark:text-red-400";

          const progressBg =
            genre.accentColor === "matcha"
              ? "bg-[#5B8267]"
              : genre.accentColor === "sky"
              ? "bg-[#2E90D9]"
              : genre.accentColor === "amber"
              ? "bg-[#E8A33D]"
              : genre.accentColor === "gray"
              ? "bg-[#4A6B82]"
              : "bg-[#DC2626]";

          return (
            <div
              key={genre.id}
              onMouseEnter={() => setSelectedGenreId(genre.id)}
              onMouseLeave={() => setSelectedGenreId(null)}
              className={`rounded-2xl p-4 bg-white dark:bg-slate-900 border transition-all duration-200 shadow-xs flex flex-col justify-between space-y-3.5 ${
                isHighlighted
                  ? `border-2 ${borderAccent} shadow-md -translate-y-0.5`
                  : "border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              {/* Card Header: Genre & Japanese Subtitle */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold font-japanese uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {genre.japaneseName}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${bgBadge}`}>
                    {genre.percentage}%
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {genre.name}
                </h3>
              </div>

              {/* Time Spent (Prominent Metric) */}
              <div className="space-y-1 pt-0.5">
                <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>Thời gian học đã xem:</span>
                </div>
                <div className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                  {genre.timeFormatted}
                </div>

                {/* Progress bar showing proportion */}
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-1.5">
                  <div
                    className={`h-full rounded-full ${progressBg}`}
                    style={{ width: `${(genre.percentage / 38.1) * 100}%` }}
                  />
                </div>
              </div>

              {/* Detailed Breakdown: Videos Count & Averages */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                {/* Videos Watched */}
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Tv className="w-3 h-3 text-slate-400" />
                    <span>Số video:</span>
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {genre.videoCount} video
                  </span>
                </div>

                {/* Average Duration per video */}
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Thời lượng TB:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                    {genre.averageDuration}
                  </span>
                </div>
              </div>

              {/* Card Footer: Last Watched */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span>Xem gần nhất:</span>
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  {genre.lastWatchedText}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

// Also export as VideoGenreInterests for backwards compatibility
export const VideoGenreInterests = GenreWatchStatistics;
