"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, Compass, Video, ListVideo } from "lucide-react";
import { ImportVideoButton } from "@/components/video/import-video-button";
import { DiscoveryTab } from "@/types/discovery";
import { cn } from "@/lib/utils";

interface NavTabsProps {
  activeTab: DiscoveryTab;
  onTabChange: (tab: DiscoveryTab) => void;
  onImportClick?: () => void;
}

export function NavTabs({
  activeTab,
  onTabChange,
  onImportClick,
}: NavTabsProps) {
  const tabs: { id: DiscoveryTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "library", label: "Thư viện", icon: Bookmark },
    { id: "explore", label: "Khám phá", icon: Compass },
    { id: "shorts", label: "Shorts", icon: Video },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 pb-4">
      <h1 className="text-3xl font-extrabold tracking-tight text-[#2d3436]">
        Học qua video
      </h1>

      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-slate-100/90 border border-slate-200 shadow-inner">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200",
                  isActive
                    ? "bg-[#0f172a] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Link to My Imported Videos */}
        <Link
          href="/my-videos"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 border border-slate-200/90 dark:border-slate-700 shadow-2xs hover:border-[#5B8267]/40 transition-all active:scale-98"
          title="Xem danh sách video đã nhập và trạng thái xử lý AI"
        >
          <ListVideo className="w-3.5 h-3.5 text-[#5B8267]" />
          <span>Video đã nhập</span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#2E90D9]" title="Có video đang xử lý" />
        </Link>

        {/* Import Video Button */}
        <ImportVideoButton onClick={onImportClick} />
      </div>
    </div>
  );
}

