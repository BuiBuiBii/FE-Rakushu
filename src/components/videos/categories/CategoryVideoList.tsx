"use client";

import React from "react";
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  Film,
} from "lucide-react";
import {
  ContentCategoryDto,
  VideoDetailDto,
  getCategoryVietnameseName,
  getCategoryLucideIcon,
} from "@/types/category-videos";
import { VideoCardItem } from "./VideoCardItem";
import { cn } from "@/lib/utils";

interface CategoryVideoListProps {
  category: ContentCategoryDto | null;
  videos: VideoDetailDto[];
  totalCount: number;
  pageNumber: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  searchKey: string;
  onSearchChange: (searchKey: string) => void;
  isLoading: boolean;
  isSampleData?: boolean;
  error?: string | null;
  onRetry?: () => void;
  className?: string;
}

const stripHtmlTags = (value: string) =>
  value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

export function CategoryVideoList({
  category,
  videos,
  totalCount,
  pageNumber,
  totalPages,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
  searchKey,
  onSearchChange,
  isLoading,
  isSampleData = false,
  error,
  onRetry,
  className,
}: CategoryVideoListProps) {
  const categoryTitle = category
    ? getCategoryVietnameseName(category.name, category.slug)
    : "Danh sách Video bài giảng";
  const categoryDescription = category?.description
    ? stripHtmlTags(category.description)
    : "";

  const CategoryIcon = getCategoryLucideIcon(category?.name, category?.slug);

  return (
    <section
      className={cn(
        "rounded-2xl p-4 sm:p-5 border flex flex-col h-full max-h-full min-h-0 overflow-hidden",
        "bg-white dark:bg-[#1E293B]",
        "border-slate-200/80 dark:border-slate-800",
        "shadow-xs",
        className
      )}
    >
      {/* 1. Header & Thanh Tìm Kiếm - Cố định ở đầu thẻ */}
      <div className="shrink-0 space-y-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <div className="flex items-center gap-2">
              {/* Biểu tượng thể loại đồng bộ 100% màu sắc và phong cách với thẻ bên trái */}
              <span className="w-8 h-8 rounded-xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/20 flex items-center justify-center shrink-0">
                <CategoryIcon className="w-4 h-4" />
              </span>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F8FAFC]">
                {categoryTitle}
              </h2>
              {category?.japaneseName && (
                <span className="text-xs font-japanese text-slate-500 dark:text-slate-400 opacity-80 hidden sm:inline">
                  ({category.japaneseName})
                </span>
              )}
            </div>

            {categoryDescription && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl line-clamp-1">
                {categoryDescription}
              </p>
            )}
          </div>

          {/* Badge Tổng số video */}
          <div className="shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 tabular-nums">
              <Film className="w-3.5 h-3.5" />
              <span>{totalCount} video bài giảng</span>
            </span>
          </div>
        </div>

        {/* Thanh Tìm kiếm Video */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchKey}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm kiếm video bài giảng theo tiêu đề..."
            className={cn(
              "w-full pl-10 pr-9 py-2 rounded-xl text-xs sm:text-sm border transition-all",
              "bg-slate-50 dark:bg-slate-900/60",
              "border-slate-200 dark:border-slate-800",
              "text-slate-800 dark:text-slate-200 placeholder:text-slate-400",
              "focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
            )}
          />
          {searchKey && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Trạng thái Lỗi */}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center justify-between text-xs text-rose-700 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-900/60 font-bold hover:bg-rose-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Thử lại</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. Vùng Cuộn Video Độc Lập - Giới hạn chiều cao, chỉ cuộn chuột bên trong thẻ */}
      <div className="flex-1 min-h-0 overflow-y-auto py-3 pr-1 sm:pr-1.5 scrollbar-thin">
        {isLoading ? (
          // Skeleton Loading Grid
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-4.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#1E293B] animate-pulse space-y-3"
              >
                <div className="aspect-video w-full bg-slate-200 dark:bg-slate-700/60" />
                <div className="p-4 space-y-2">
                  <div className="h-4 w-1/3 bg-slate-200 dark:bg-slate-700/60 rounded" />
                  <div className="h-5 w-4/5 bg-slate-200 dark:bg-slate-700/60 rounded" />
                  <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded" />
                  <div className="h-8 w-full bg-slate-200 dark:bg-slate-700/60 rounded-xl mt-3" />
                </div>
              </div>
            ))}
          </div>
        ) : videos.length === 0 ? (
          // Empty State
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center text-xs text-slate-400 gap-3 py-8">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <Film className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-sm">
              <p className="font-bold text-sm text-slate-700 dark:text-slate-300">
                {searchKey
                  ? `Không tìm thấy video nào khớp với từ khóa "${searchKey}"`
                  : "Chưa có video bài giảng nào trong thể loại này."}
              </p>
              <p className="text-[11px] text-slate-400">
                {searchKey
                  ? "Hãy thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc."
                  : "Curator đang kiểm duyệt và bổ sung thêm video mới cho thể loại này."}
              </p>
            </div>
            {searchKey && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="mt-1 px-3 py-1.5 rounded-xl font-bold text-xs bg-[#5B8267]/10 hover:bg-[#5B8267] text-[#5B8267] dark:text-emerald-400 hover:text-white transition-all cursor-pointer"
              >
                Xóa tìm kiếm
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-4.5">
            {videos.map((video) => (
              <VideoCardItem key={video.id} video={video} />
            ))}
          </div>
        )}
      </div>

      {/* 3. Thanh Phân trang - Cố định ở chân thẻ */}
      {totalPages > 1 && (
        <div className="shrink-0 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
          <button
            type="button"
            disabled={!hasPreviousPage || isLoading}
            onClick={() => onPageChange(pageNumber - 1)}
            className={cn(
              "px-3 py-1.5 rounded-xl font-semibold border flex items-center gap-1 transition-all cursor-pointer",
              !hasPreviousPage || isLoading
                ? "opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400"
                : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:bg-[#5B8267] hover:text-white hover:border-[#5B8267] text-slate-700 dark:text-slate-200"
            )}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Trang trước</span>
          </button>

          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
            Trang <strong className="text-slate-900 dark:text-white">{pageNumber}</strong> / {totalPages}
          </span>

          <button
            type="button"
            disabled={!hasNextPage || isLoading}
            onClick={() => onPageChange(pageNumber + 1)}
            className={cn(
              "px-3 py-1.5 rounded-xl font-semibold border flex items-center gap-1 transition-all cursor-pointer",
              !hasNextPage || isLoading
                ? "opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400"
                : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:bg-[#5B8267] hover:text-white hover:border-[#5B8267] text-slate-700 dark:text-slate-200"
            )}
          >
            <span>Trang sau</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </section>
  );
}

export default CategoryVideoList;
