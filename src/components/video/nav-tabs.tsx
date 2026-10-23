import React from "react";
import { Search, X } from "lucide-react";
import { ImportVideoButton } from "@/components/video/import-video-button";
import { DiscoveryTab } from "@/types/discovery";

interface NavTabsProps {
  activeTab?: DiscoveryTab;
  onTabChange?: (tab: DiscoveryTab) => void;
  searchQuery?: string;
  onSearch?: (query: string) => void;
  onImportClick?: () => void;
  isLoading?: boolean;
}

export function NavTabs({
  searchQuery = "",
  onSearch,
  onImportClick,
  isLoading,
}: NavTabsProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-1 animate-pulse">
        {/* Thanh Search Skeleton */}
        <div className="relative flex-1 max-w-full sm:max-w-xl md:max-w-2xl lg:max-w-3xl">
          <div className="w-full h-10 sm:h-10.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60" />
        </div>

        {/* Nút Import video Skeleton */}
        <div className="shrink-0 flex items-center justify-end">
          <div className="w-32 sm:w-36 h-10 sm:h-10.5 rounded-full bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-1">
      {/* Thanh Search nằm bên trái dưới góc của tab thể loại - kéo dài rộng rãi */}
      {onSearch && (
        <div className="relative flex-1 max-w-full sm:max-w-xl md:max-w-2xl lg:max-w-3xl">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search immersive videos..."
            className="w-full pl-10 pr-8 py-2 sm:py-2.5 rounded-full bg-slate-100/90 dark:bg-slate-900/90 hover:bg-slate-100 dark:hover:bg-slate-900 focus:bg-white dark:focus:bg-slate-950 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 border border-slate-200 dark:border-slate-800 focus:border-[#5B8267] focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 transition-all shadow-2xs"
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

      {/* Nút Import video được đổi vị trí nằm ở hàng dưới, bên phải cùng */}
      {onImportClick && (
        <div className="shrink-0 flex items-center justify-end">
          <ImportVideoButton onClick={onImportClick} />
        </div>
      )}
    </div>
  );
}

