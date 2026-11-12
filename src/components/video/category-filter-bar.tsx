"use client";

import React from "react";
import {
  LayoutGrid,
  Compass,
  Mic,
  Cpu,
  Sparkles,
  Newspaper,
  Lightbulb,
  Search,
  X,
} from "lucide-react";
import { CategoryFilter, DiscoveryTab } from "@/types/discovery";
import { ImportVideoButton } from "@/components/video/import-video-button";
import { cn } from "@/lib/utils";

interface CategoryFilterBarProps {
  categories: CategoryFilter[];
  activeCategoryId: string;
  onSelectCategory: (id: string) => void;
  activeTab?: DiscoveryTab;
  onTabChange?: (tab: DiscoveryTab) => void;
  searchQuery?: string;
  onSearch?: (query: string) => void;
  onImportClick?: () => void;
  isLoading?: boolean;
}

export function CategoryFilterBar({
  categories,
  activeCategoryId,
  onSelectCategory,
  activeTab = "curated",
  onTabChange,
  searchQuery = "",
  onSearch,
  onImportClick,
  isLoading,
}: CategoryFilterBarProps) {
  if (isLoading) {
    return (
      <div className="w-full space-y-3 py-1 animate-pulse">
        {/* Hàng 1: Category Filter Chips + Nút Tải video Skeleton */}
        <div className="w-full flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar py-1 -my-1">
            <div className="flex items-center gap-2.5 min-w-max">
              {["w-20", "w-24", "w-22", "w-26", "w-16", "w-20", "w-32", "w-28"].map((w, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "h-8.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60",
                    w
                  )}
                />
              ))}
            </div>
          </div>
          <div className="shrink-0">
            <div className="h-9.5 w-32 rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>

        {/* Hàng 2: 2 tabs + Thanh tìm kiếm Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="h-9.5 w-52 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60" />
          <div className="h-9.5 flex-1 max-w-full sm:max-w-md md:max-w-lg rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60" />
        </div>
      </div>
    );
  }
  const tabs: { id: DiscoveryTab; label: string }[] = [
    { id: "curated", label: "Video Curator" },
    { id: "my_videos", label: "Video Learner" },
  ];

  const getIcon = (type: CategoryFilter["iconType"]) => {
    switch (type) {
      case "all":
        return LayoutGrid;
      case "beginner":
        return Compass;
      case "podcast":
        return Mic;
      case "tech":
        return Cpu;
      case "ai":
        return Sparkles;
      case "news":
        return Newspaper;
      case "inspiration":
        return Lightbulb;
      default:
        return LayoutGrid;
    }
  };

  return (
    <div className="w-full space-y-3 py-1">
      {/* 1. Hàng Thể loại (Category Filter Chips) + Nút Tải video bên phải cùng */}
      <div className="w-full flex items-center justify-between gap-3">
        {/* Category Filter Chips (Bên trái, cuộn ngang) */}
        <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar py-1 -my-1">
          <div className="flex items-center gap-2 min-w-max">
            {categories.map((cat) => {
              const Icon = getIcon(cat.iconType);
              const isActive = activeCategoryId === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer whitespace-nowrap",
                    isActive
                      ? "bg-slate-200/90 dark:bg-slate-700 text-slate-900 dark:text-white border-slate-300 dark:border-slate-600 shadow-sm font-bold"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                  )}
                >
                  <Icon className={cn("w-3.5 h-3.5", isActive ? "text-slate-700 dark:text-slate-200" : "text-slate-500 dark:text-slate-400")} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Nút Nhập video mới (Cùng hàng thể loại, bên phải cùng) */}
        {onImportClick && (
          <div className="shrink-0">
            <ImportVideoButton onClick={onImportClick} label="Nhập video mới" />
          </div>
        )}
      </div>

      {/* 2. Hàng bên dưới Thể loại: 2 Tab (Video Curator / Video Learner) + Thanh tìm kiếm */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5">
        {/* 2 Tabs: Video Curator & Video Learner */}
        {onTabChange && (
          <div className="shrink-0">
            <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-inner">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => onTabChange(tab.id)}
                    className={cn(
                      "inline-flex items-center px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap",
                      isActive
                        ? "bg-[#0f172a] dark:bg-[#5B8267] text-white shadow-sm font-bold"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60"
                    )}
                  >
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Thanh tìm kiếm (Nằm ở hàng dưới, bên phải) */}
        {onSearch && (
          <div className="relative flex-1 max-w-full sm:max-w-md md:max-w-lg lg:max-w-xl">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search immersive videos..."
              className="w-full pl-10 pr-8 py-2 rounded-full bg-slate-100/90 dark:bg-slate-900/90 hover:bg-slate-100 dark:hover:bg-slate-900 focus:bg-white dark:focus:bg-slate-950 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 border border-slate-200 dark:border-slate-800 focus:border-[#5B8267] focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 transition-all shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearch("")}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}