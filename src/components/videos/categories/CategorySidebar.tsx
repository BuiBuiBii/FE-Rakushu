"use client";

import React from "react";
import { FolderTree, Compass, ChevronRight, Sparkles } from "lucide-react";
import { ContentCategoryDto } from "@/types/category-videos";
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
  return (
    <aside
      className={cn(
        "rounded-2xl p-4 sm:p-5 border flex flex-col h-full",
        "bg-white dark:bg-[#1E293B]",
        "border-slate-200/80 dark:border-slate-800",
        "shadow-xs",
        className
      )}
    >
      {/* Header Sidebar */}
      <div className="flex items-center gap-2.5 pb-4 border-b border-slate-200/80 dark:border-slate-800">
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

      {/* Danh sách các Thể loại (Scrollable nếu nhiều mục) */}
      <div className="py-3 space-y-1.5 flex-1 overflow-y-auto pr-1 scrollbar-thin">
        {isLoading ? (
          // Skeleton Loading
          Array.from({ length: 6 }).map((_, idx) => (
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
          categories.map((cat) => {
            const isSelected = cat.id === selectedCategoryId;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={cn(
                  "w-full text-left p-3 rounded-xl border transition-all duration-150 cursor-pointer group",
                  "flex items-center justify-between gap-2.5",
                  isSelected
                    ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-[#5B8267]/50 text-[#5B8267] dark:text-emerald-400 shadow-xs font-semibold ring-1 ring-[#5B8267]/30"
                    : "bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:border-slate-300 dark:hover:border-slate-700"
                )}
              >
                <div className="min-w-0 flex-1">
                  {/* Tên tiếng Việt */}
                  <div className="text-xs sm:text-sm font-bold truncate">
                    {cat.name}
                  </div>

                  {/* Tên tiếng Nhật Furigana / Japanese Name */}
                  {cat.japaneseName && (
                    <div className="text-[11px] font-japanese opacity-80 truncate text-slate-500 dark:text-slate-400 mt-0.5">
                      {cat.japaneseName}
                    </div>
                  )}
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
          })
        )}
      </div>

      {/* Footer gợi ý nhỏ */}
      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-400 flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>Dữ liệu video được tuyển chọn từ Curator</span>
      </div>
    </aside>
  );
}

export default CategorySidebar;
