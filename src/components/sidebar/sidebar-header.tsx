"use client";

import React from "react";
import { cn } from "@/lib/utils";

import { LogoIcon } from "@/components/ui/logo";

interface SidebarHeaderProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export function SidebarHeader({
  isCollapsed,
  onToggleCollapse,
}: SidebarHeaderProps) {
  return (
    <div className="flex items-center w-full h-11 mb-2">
      {/* Centered Logo: Cố định vị trí, bấm để toggle mở/đóng */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="w-11 h-11 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0 p-0.5"
        title={isCollapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
        aria-label="Thanh điều hướng"
      >
        <LogoIcon className="w-10 h-10" />
      </button>

      {/* Brand Title & Subtitle (Trượt mở mượt mà, không rớt dòng) */}
      <div
        className={cn(
          "flex flex-col whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
          !isCollapsed
            ? "opacity-100 max-w-[170px] translate-x-0 ml-2.5 pointer-events-auto delay-75"
            : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
        )}
      >
        <span className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug truncate">
          Rakushu
        </span>
        <span className="text-[10px] font-bold tracking-widest text-slate-400 dark:text-slate-500 uppercase truncate">
          JAPANESE VIDEO
        </span>
      </div>
    </div>
  );
}

