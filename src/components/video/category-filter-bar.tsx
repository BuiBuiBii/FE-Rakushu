"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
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
  ChevronDown,
  Check,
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
  activeCategoryId = "all",
  onSelectCategory,
  activeTab = "curated",
  onTabChange,
  searchQuery = "",
  onSearch,
  onImportClick,
  isLoading,
}: CategoryFilterBarProps) {
  // Combobox Popover states
  const [isComboboxOpen, setIsComboboxOpen] = useState(false);
  const [comboboxSearch, setComboboxSearch] = useState("");
  const comboboxRef = useRef<HTMLDivElement>(null);

  // Click outside to close combobox
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        comboboxRef.current &&
        !comboboxRef.current.contains(event.target as Node)
      ) {
        setIsComboboxOpen(false);
      }
    }
    if (isComboboxOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isComboboxOpen]);

  // Thể loại đang được chọn hiện tại
  const currentCategory = useMemo(() => {
    return categories.find((c) => c.id === activeCategoryId) || categories[0] || null;
  }, [categories, activeCategoryId]);

  // Lọc danh sách thể loại theo ô tìm kiếm bên trong combobox
  const filteredCategories = useMemo(() => {
    if (!comboboxSearch.trim()) return categories;
    const q = comboboxSearch.toLowerCase();
    return categories.filter((c) =>
      c.label.toLowerCase().includes(q)
    );
  }, [categories, comboboxSearch]);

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

  if (isLoading) {
    return (
      <div className="w-full py-1 animate-pulse">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Skeleton Combobox ở góc trái */}
          <div className="h-10 w-44 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 shrink-0" />

          {/* Skeleton Search kéo dài */}
          <div className="h-10 flex-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60" />

          {/* Skeleton 2 Tabs & Nút Nhập video mới ở bên phải */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="h-10 w-52 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60" />
            <div className="h-10 w-32 rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    );
  }

  const ActiveIcon = currentCategory ? getIcon(currentCategory.iconType) : LayoutGrid;
  const isFiltered = activeCategoryId !== "all";

  return (
    <div className="w-full py-1">
      {/* 
        Thanh điều khiển 1 hàng theo bố cục:
        [Combobox Thể loại góc trái] ──── [Thanh Search kéo dài] ──── [Tabs Video Curator/Learner] [Nút Nhập video mới]
      */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
        {/* 1. Combobox Thể loại nằm ở góc bên trái */}
        <div className="relative shrink-0" ref={comboboxRef}>
          <button
            type="button"
            onClick={() => setIsComboboxOpen((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium border transition-all duration-200 cursor-pointer shadow-2xs whitespace-nowrap",
              isFiltered
                ? "bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border-[#5B8267]/50 dark:border-[#7da78c]/55 font-bold ring-1 ring-[#5B8267]/25 dark:ring-[#7da78c]/35"
                : "bg-slate-100/90 dark:bg-slate-900/90 hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800"
            )}
            title="Chọn 1 thể loại để lọc"
          >
            <ActiveIcon
              className={cn(
                "w-3.5 h-3.5 shrink-0",
                isFiltered ? "text-[#5B8267] dark:text-[#a3c4ad]" : "opacity-70"
              )}
            />
            <span className="truncate max-w-[130px] sm:max-w-[160px]">
              {currentCategory?.label || "Toàn bộ"}
            </span>

            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 opacity-60 shrink-0 transition-transform duration-200",
                isComboboxOpen && "rotate-180"
              )}
            />
          </button>

          {/* Combobox Dropdown Popover */}
          {isComboboxOpen && (
            <div className="absolute left-0 top-full mt-2 z-50 w-64 sm:w-72 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl p-2.5 animate-in fade-in zoom-in-95 text-xs">
              {/* Search input bên trong combobox */}
              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={comboboxSearch}
                  onChange={(e) => setComboboxSearch(e.target.value)}
                  placeholder="Tìm kiếm thể loại..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267]"
                />
                {comboboxSearch && (
                  <button
                    type="button"
                    onClick={() => setComboboxSearch("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Danh sách các thể loại (chỉ chọn 1) */}
              <div className="max-h-60 overflow-y-auto space-y-0.5 no-scrollbar py-0.5">
                {filteredCategories.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 text-xs">
                    Không tìm thấy thể loại phù hợp.
                  </div>
                ) : (
                  filteredCategories.map((cat) => {
                    const isSelected = activeCategoryId === cat.id;
                    const Icon = getIcon(cat.iconType);

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          onSelectCategory(cat.id);
                          setIsComboboxOpen(false);
                          setComboboxSearch("");
                        }}
                        className={cn(
                          "w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer text-left",
                          isSelected
                            ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#143d22] dark:text-[#c7dccd] font-bold"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon
                            className={cn(
                              "w-3.5 h-3.5 shrink-0",
                              isSelected ? "text-[#5B8267] dark:text-[#a3c4ad]" : "text-slate-400"
                            )}
                          />
                          <span className="truncate">{cat.label}</span>
                        </div>

                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* 2. Thanh tìm kiếm Search (Kéo dài lấp đầy khoảng giữa) */}
        {onSearch && (
          <div className="relative flex-1 min-w-[180px]">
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

        {/* 3. Nhóm bên phải: 2 Tabs Video Curator/Learner nằm kế bên nút Nhập video mới */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* 2 Tabs: Video Curator & Video Learner */}
          {onTabChange && (
            <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-inner shrink-0">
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
          )}

          {/* Nút Nhập video mới */}
          {onImportClick && (
            <div className="shrink-0">
              <ImportVideoButton onClick={onImportClick} label="Nhập video mới" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
