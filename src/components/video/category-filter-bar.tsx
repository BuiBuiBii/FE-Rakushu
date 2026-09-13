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
} from "lucide-react";
import { CategoryFilter } from "@/types/discovery";
import { cn } from "@/lib/utils";

interface CategoryFilterBarProps {
  categories: CategoryFilter[];
  activeCategoryId: string;
  onSelectCategory: (id: string) => void;
}

export function CategoryFilterBar({
  categories,
  activeCategoryId,
  onSelectCategory,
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
    <div className="w-full overflow-x-auto no-scrollbar py-2">
      <div className="flex items-center gap-2.5 min-w-max">
        {categories.map((cat) => {
          const Icon = getIcon(cat.iconType);
          const isActive = activeCategoryId === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition-all duration-200",
                isActive
                  ? "bg-slate-200/90 text-slate-900 border-slate-300 shadow-sm"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <Icon className="w-3.5 h-3.5 text-slate-500" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

