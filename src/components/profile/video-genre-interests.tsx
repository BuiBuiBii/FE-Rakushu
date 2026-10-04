"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  Clock,
  Tv,
  BarChart3,
  ArrowRight,
  PieChart,
  Sparkles,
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

  const totalVideos = stats.reduce((acc, curr) => acc + curr.videoCount, 0);
  const displayHours = filteredHours ?? totalImmersionHours;

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
      {/* 1. Section Header & Overall Summary Badges */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5B8267] dark:text-emerald-400">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Phân tích thời lượng Immersion</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
            Phân bổ thời gian Immersion theo thể loại
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
            Tỷ trọng thời gian học thực tế theo từng thể loại yêu thích.
          </p>
        </div>

        {/* Overview Badges + Filter */}
        <div className="flex items-center flex-wrap gap-2 text-xs font-semibold shrink-0">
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

          <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>
              Tổng: <strong className="text-slate-900 dark:text-white">{displayHours} giờ</strong>
            </span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Tv className="w-3.5 h-3.5 text-[#2E90D9]" />
            <span>
              Tổng: <strong className="text-slate-900 dark:text-white">{totalVideos} video</strong>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Interactive Segmented Progress Bar */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
            <BarChart3 className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Tỷ trọng thời lượng học ({periodLabel || "Tháng này"})</span>
          </div>
          <span className="text-[11px] font-medium text-slate-400">
            {displayHours} giờ học thực tế
          </span>
        </div>

        {/* Segmented Timeline Bar */}
        <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex shadow-inner">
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

        {/* Concise Genre Summary Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-2">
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
              <div
                key={genre.id}
                onMouseEnter={() => setSelectedGenreId(genre.id)}
                onMouseLeave={() => setSelectedGenreId(null)}
                className={`p-3 rounded-xl border transition-all text-left space-y-1 ${
                  isHighlighted
                    ? "bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 shadow-xs"
                    : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 truncate">
                    <span className={`w-2 h-2 rounded-full ${dotClass} shrink-0`} />
                    <span className="truncate">{genre.name.split("&")[0].trim()}</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-[11px]">
                    {genre.percentage}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{genre.timeFormatted}</span>
                  <span>{genre.videoCount} video</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. PROMINENT NAVIGATION BUTTON to the dedicated screen */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Xem biểu đồ tròn chi tiết và danh sách tất cả video đã học theo thể loại trên màn hình riêng biệt.
        </p>

        <Link
          href="/profile/stats"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-xs hover:shadow-md transition-all shrink-0 group"
        >
          <PieChart className="w-4 h-4 text-emerald-100" />
          <span>Xem chi tiết & danh sách video theo thể loại</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
};

export const VideoGenreInterests = GenreWatchStatistics;
