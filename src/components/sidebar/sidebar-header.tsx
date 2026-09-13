"use client";

import React from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

interface SidebarHeaderProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export function SidebarHeader({
  isCollapsed,
  onToggleCollapse,
}: SidebarHeaderProps) {
  if (isCollapsed) {
    return (
      <div className="flex justify-center py-2">
        <button
          onClick={onToggleCollapse}
          aria-label="Mở rộng thanh điều hướng"
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
          title="Mở rộng"
        >
          <PanelLeftOpen className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between px-1 py-1">
      {/* Brand logo & title */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-[#5B8267] flex items-center justify-center text-white text-lg font-bold shadow-md shadow-[#5B8267]/20">
          楽
        </div>
        <div className="flex flex-col">
          <span className="text-base font-extrabold text-white tracking-tight leading-snug">
            Rakushu
          </span>
          <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            JAPANESE VIDEO
          </span>
        </div>
      </div>

      {/* Collapse Toggle Button */}
      <button
        onClick={onToggleCollapse}
        aria-label="Thu gọn thanh điều hướng"
        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
        title="Thu gọn"
      >
        <PanelLeftClose className="w-5 h-5" />
      </button>
    </div>
  );
}

