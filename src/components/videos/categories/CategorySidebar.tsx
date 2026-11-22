"use client";

import React, { useState } from "react";
import {
  FolderTree,
  ChevronRight,
  ChevronDown,
  Layers,
  Sparkles,
} from "lucide-react";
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
  // Tách thành 2 nhóm: 2 Chủ đề nhiều từ/video nhất & Nhóm các chủ đề khác
  const majorCategories = categories.filter((c) => !c.isMinor);
  const minorCategories = categories.filter((c) => Boolean(c.isMinor));

  // Đảm bảo hiển thị đúng 2 chủ đề nhiều nhất lên đầu, các chủ đề còn lại đưa vào "Chủ đề khác"
  const top2Categories =
    majorCategories.length >= 2
      ? majorCategories.slice(0, 2)
      : categories.slice(0, 2);

  const otherCategories = categories.filter(
    (c) => !top2Categories.some((top) => top.id === c.id)
  );

  // Kiểm tra nếu category đang chọn thuộc nhóm "Khác"
  const isMinorSelected = otherCategories.some((c) => c.id === selectedCategoryId);
  const [isOtherExpanded, setIsOtherExpanded] = useState<boolean>(isMinorSelected);

  // Tự động mở rộng nhóm khác nếu đang chọn 1 mục trong đó
  React.useEffect(() => {
    if (isMinorSelected) {
      setIsOtherExpanded(true);
    }
  }, [isMinorSelected]);

  return (
    <aside
      className={cn(
        "rounded-2xl p-4 sm:p-5 border flex flex-col h-full max-h-full overflow-hidden",
        "bg-white dark:bg-[#1E293B]",
        "border-slate-200/80 dark:border-slate-800",
        "shadow-xs",
        className
      )}
    >
      {/* Header Sidebar - Cố định không cuộn */}
      <div className="flex items-center gap-2.5 pb-3.5 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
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

      {/* Danh sách Thể loại: CHỈ CUỘN RIÊNG KHỐI NÀY, không kéo dài cả trang */}
      <div className="py-3 space-y-1.5 flex-1 min-h-0 overflow-y-auto pr-1 scrollbar-thin">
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
          <>
            {/* 1. 2 Chủ đề nhiều từ / video nhất */}
            <div className="space-y-1.5">
              {top2Categories.map((cat) => {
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
                      <div className="text-xs sm:text-sm font-bold truncate flex items-center gap-1.5">
                        {cat.icon && <span className="text-sm">{cat.icon}</span>}
                        <span className="truncate">{cat.name}</span>
                      </div>

                      {/* Tên tiếng Nhật */}
                      {cat.japaneseName && (
                        <div className="text-[11px] font-japanese opacity-80 truncate text-slate-500 dark:text-slate-400 mt-0.5 pl-0.5">
                          {cat.japaneseName}
                        </div>
                      )}
                    </div>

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
              })}
            </div>

            {/* 2. Nhóm "Khác" (Các chủ đề còn lại) */}
            {otherCategories.length > 0 && (
              <div className="pt-2">
                <div className="pt-2 pb-1 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsOtherExpanded((prev) => !prev)}
                    className={cn(
                      "w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer",
                      "flex items-center justify-between gap-2",
                      isMinorSelected
                        ? "bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/40 text-amber-700 dark:text-amber-300 font-bold"
                        : "bg-slate-100/70 dark:bg-slate-800/50 border-slate-200/70 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 hover:bg-slate-200/60"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm">📁</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          Chủ đề khác (Ít video)
                        </div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500">
                          {otherCategories.length} chủ đề bổ sung
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        Khác
                      </span>
                      {isOtherExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>
                </div>

                {/* Danh sách các chủ đề con trong nhóm Khác khi mở rộng */}
                {isOtherExpanded && (
                  <div className="pl-2 pt-1 space-y-1 border-l-2 border-slate-200 dark:border-slate-700 ml-2 mt-1">
                    {otherCategories.map((cat) => {
                      const isSelected = cat.id === selectedCategoryId;

                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => onSelectCategory(cat.id)}
                          className={cn(
                            "w-full text-left p-2 rounded-lg border transition-all text-xs cursor-pointer",
                            "flex items-center justify-between gap-2",
                            isSelected
                              ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 border-[#5B8267] text-[#5B8267] dark:text-emerald-400 font-bold shadow-2xs"
                              : "bg-slate-50/40 dark:bg-slate-900/30 border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold truncate flex items-center gap-1.5">
                              {cat.icon && <span>{cat.icon}</span>}
                              <span className="truncate">{cat.name}</span>
                            </div>
                            {cat.japaneseName && (
                              <div className="text-[10px] font-japanese opacity-75 truncate text-slate-400 mt-0.5">
                                {cat.japaneseName}
                              </div>
                            )}
                          </div>

                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] dark:bg-emerald-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

export default CategorySidebar;
