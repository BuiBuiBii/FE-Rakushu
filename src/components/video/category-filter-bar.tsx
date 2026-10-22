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
  Bookmark,
  Video,
} from "lucide-react";
import { CategoryFilter, DiscoveryTab } from "@/types/discovery";
import { cn } from "@/lib/utils";

interface CategoryFilterBarProps {
  categories: CategoryFilter[];
  activeCategoryId: string;
  onSelectCategory: (id: string) => void;
  activeTab?: DiscoveryTab;
  onTabChange?: (tab: DiscoveryTab) => void;
  onImportClick?: () => void;
  isLoading?: boolean;
}

export function CategoryFilterBar({
  categories,
  activeCategoryId,
  onSelectCategory,
  activeTab = "library",
  onTabChange,
  isLoading,
}: CategoryFilterBarProps) {
  if (isLoading) {
    return (
      <div className="w-full flex items-center justify-between gap-3.5 py-1 animate-pulse">
        {/* Category Filter Chips Skeleton (Bên trái) */}
        <div className="flex-1 overflow-x-auto no-scrollbar py-1 -my-1">
          <div className="flex items-center gap-2.5 min-w-max">
            {["w-20", "w-24", "w-22", "w-26", "w-16", "w-20", "w-32"].map((w, idx) => (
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

        {/* 3 tabs Skeleton (Bên phải cùng) */}
        <div className="shrink-0">
          <div className="h-9 w-60 sm:w-64 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60" />
        </div>
      </div>
    );
  }
  const tabs: { id: DiscoveryTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "library", label: "Thư viện", icon: Bookmark },
    { id: "explore", label: "Khám phá", icon: Compass },
    { id: "shorts", label: "Shorts", icon: Video },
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
    <div className="w-full flex items-center justify-between gap-3.5 py-1">
      {/* Category Filter Chips (Bên trái) */}
      <div className="flex-1 overflow-x-auto no-scrollbar py-1 -my-1">
        <div className="flex items-center gap-2.5 min-w-max">
          {categories.map((cat) => {
            const Icon = getIcon(cat.iconType);
            const isActive = activeCategoryId === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer",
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

      {/* 3 tabs: Thư viện, Khám phá, Shorts đưa lên hàng trên (Bên phải cùng) */}
      {onTabChange && (
        <div className="shrink-0">
          <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-inner">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer",
                    isActive
                      ? "bg-[#0f172a] dark:bg-[#5B8267] text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}