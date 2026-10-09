"use client";

import React from "react";
import { Bookmark, Compass, Video } from "lucide-react";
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
    <div className="flex items-center justify-end gap-2.5 flex-wrap py-1">
      <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-slate-100/90 border border-slate-200 shadow-inner">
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

      {/* Import Video Button */}
      <ImportVideoButton onClick={onImportClick} />
    </div>
  );
}

