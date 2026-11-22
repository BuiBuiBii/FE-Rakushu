"use client";

import React from "react";
import { FolderTree, ChevronRight } from "lucide-react";
import {
  ContentCategoryDto,
  getCategoryVietnameseName,
  getCategoryIcon,
  isCategoryPopular,
} from "@/types/category-videos";
import { cn } from "@/lib/utils";

interface CategorySidebarProps {
  categories: ContentCategoryDto[];
  selectedCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  isLoading?: boolean;
  className?: string;
}

export function CategorySidebar({
  categories,
  selectedCategoryId,
  onSelectCategory,
  isLoading = false,
  className,
}: CategorySidebarProps) {
  // Phân tách thành 2 nhóm: Chủ đề chính và Chủ đề khác (ít video hơn)
  const popularCategories = categories.filter((c) =>
    isCategoryPopular(c.name, c.slug)
  );
  const otherCategories = categories.filter(
    (c) => !isCategoryPopular(c.name, c.slug)
  );

  const renderCategoryItem = (cat: ContentCategoryDto) => {
    const isSelected = cat.id === selectedCategoryId;
    const vietnameseName = getCategoryVietnameseName(cat.name, cat.slug);
    const icon = getCategoryIcon(cat.name, cat.slug);

    return (
      <button
        key={cat.id}
        type="button"
        onClick={() => onSelectCategory(cat.id)}
        className={cn(
          "w-full text-left p-2.5 sm:p-3 rounded-xl border transition-all duration-150 cursor-pointer group",
          "flex items-center justify-between gap-2.5",
          isSelected
            ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-[#5B8267]/50 text-[#5B8267] dark:text-emerald-400 shadow-xs font-semibold ring-1 ring-[#5B8267]/30"
            : "bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:border-slate-300 dark:hover:border-slate-700"
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {/* Biểu tượng thể loại */}
          <span className="text-base shrink-0 select-none">{icon}</span>

          <div className="min-w-0 flex-1">
            {/* Tên tiếng Việt */}
            <div className="text-xs sm:text-sm font-bold truncate">
              {vietnameseName}
            </div>

            {/* Tên tiếng Nhật Furigana / Japanese Name */}
            {cat.japaneseName && (
              <div className="text-[11px] font-japanese opacity-80 truncate text-slate-500 dark:text-slate-400 mt-0.5">
                {cat.japaneseName}
              </div>
            )}
          </div>
        </div>

        {/* Mũi tên định hướng khi active hoặc hover */}
        <ChevronRight
          className={cn(
            "w-4 h-4 shrink-0 transition-transform duration-150",
            isSelected
              ? "text-[#5B8267] dark:text-emerald-400 translate-x-0.5"
              : "text-slate-400 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5"
          )}
        />
      </button>
    );
  };

  return (
    <aside
      className={cn(
        "rounded-2xl p-4 sm:p-5 border flex flex-col h-full max-h-full min-h-0 overflow-hidden",
        "bg-white dark:bg-[#1E293B]",
        "border-slate-200/80 dark:border-slate-800",
        "shadow-xs",
        className
      )}
    >
      {/* Header Sidebar - Cố định ở đầu thẻ */}
      <div className="shrink-0 flex items-center gap-2.5 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <span className="w-8 h-8 rounded-xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/20 flex items-center justify-center shrink-0">
          <FolderTree className="w-4 h-4" />
        </span>
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
            Thể loại Video
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Chọn chủ đề để xem bài giảng
          </p>
        </div>
      </div>

      {/* Danh sách các Thể loại - Cuộn độc lập bên trong thẻ */}
      <div className="py-2.5 space-y-3 flex-1 min-h-0 overflow-y-auto pr-1 scrollbar-thin">
        {isLoading ? (
          // Skeleton Loading
          Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl border border-slate-200/60 dark:border-slate-800/60 bg-slate-50/60 dark:bg-slate-900/40 animate-pulse space-y-2"
            >
              <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700/60 rounded" />
              <div className="h-3 w-1/2 bg-slate-200/60 dark:bg-slate-800 rounded" />
            </div>
          ))
        ) : categories.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Chưa có thể loại nào được tạo.
          </div>
        ) : (
          <>
            {/* 1. Nhóm Chủ đề chính */}
            {popularCategories.length > 0 && (
              <div className="space-y-1.5">
                <div className="px-1.5 pb-0.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267]" />
                  <span>Chủ đề chính</span>
                </div>
                {popularCategories.map(renderCategoryItem)}
              </div>
            )}

            {/* 2. Nhóm Chủ đề khác (Ít video hơn) */}
            {otherCategories.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <div className="px-1.5 pt-2 pb-0.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800/60">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500" />
                    <span>Chủ đề khác</span>
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                    Ít video hơn
                  </span>
                </div>
                {otherCategories.map(renderCategoryItem)}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

export default CategorySidebar;