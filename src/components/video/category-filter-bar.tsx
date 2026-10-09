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
import { CategoryFilter } from "@/types/discovery";
import { cn } from "@/lib/utils";

interface CategoryFilterBarProps {
  categories: CategoryFilter[];
  activeCategoryId: string;
  onSelectCategory: (id: string) => void;
  searchQuery?: string;
  onSearch?: (query: string) => void;
}

export function CategoryFilterBar({
  categories,
  activeCategoryId,
  onSelectCategory,
  searchQuery = "",
  onSearch,
}: CategoryFilterBarProps) {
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
    <div className="w-full flex flex-col md:flex-row md:items-center justify-between gap-3.5 py-2">
      {/* Category Filter Chips */}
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
                    ? "bg-slate-200/90 text-slate-900 border-slate-300 shadow-sm font-bold"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <Icon className={cn("w-3.5 h-3.5", isActive ? "text-slate-700" : "text-slate-500")} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Bar Placed Down With Category Tabs */}
      {onSearch && (
        <div className="relative w-full md:w-72 lg:w-80 shrink-0">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search immersive videos..."
            className="w-full pl-10 pr-8 py-2 rounded-full bg-slate-100/90 hover:bg-slate-100 focus:bg-white text-xs sm:text-sm text-slate-800 placeholder-slate-400 border border-slate-200 focus:border-[#5B8267] focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 transition-all shadow-2xs"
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
  );
}