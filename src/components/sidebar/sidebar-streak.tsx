"use client";

import React from "react";
import { Flame } from "lucide-react";
import { SidebarStreak as SidebarStreakType } from "@/types/sidebar";
import { cn } from "@/lib/utils";

interface SidebarStreakProps {
  streak: SidebarStreakType;
  isCollapsed: boolean;
}

export function SidebarStreak({ streak, isCollapsed }: SidebarStreakProps) {
  return (
    <div
      className={cn(
        "my-2 rounded-2xl transition-all duration-300 ease-out overflow-hidden",
        !isCollapsed
          ? "p-3 bg-slate-50 dark:bg-[#15202b] border border-slate-200/90 dark:border-slate-800/80 shadow-sm"
          : "p-0 bg-transparent border-transparent"
      )}
      title={isCollapsed ? `Chuỗi học tập: ${streak.daysCount} ngày liên tiếp` : undefined}
    >
      {/* Top row: Flame Icon + (Title, Subtitle, Active Badge) */}
      <div className="flex items-center min-w-0">
        {/* Fixed Flame container (w-11 h-11 để thẳng hàng với các icon khác) */}
        <div
          className={cn(
            "w-11 h-11 rounded-2xl flex flex-col items-center justify-center shrink-0 transition-colors shadow-sm",
            "bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400"
          )}
        >
          <Flame className="w-5 h-5 fill-amber-500 text-amber-500" />
          {isCollapsed && (
            <span className="text-[8px] font-black leading-none mt-0.5 text-amber-600 dark:text-amber-400">
              {streak.daysCount}d
            </span>
          )}
        </div>

        {/* Text and Active badge (mở rộng mượt mà, không rớt dòng) */}
        <div
          className={cn(
            "flex items-center justify-between flex-1 min-w-0 pr-1 whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
            !isCollapsed
              ? "opacity-100 max-w-[180px] translate-x-0 ml-2.5 pointer-events-auto delay-75"
              : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
          )}
        >
          <div className="flex flex-col min-w-0">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate">
              Chuỗi học tập
            </h4>
            <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-0.5 truncate">
              <span>{streak.daysCount} ngày liên tiếp</span>
              <span>🔥</span>
            </p>
          </div>

          {streak.isActive && (
            <span className="px-1.5 py-0.5 rounded-full text-[8px] font-black tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase shrink-0">
              ACTIVE
            </span>
          )}
        </div>
      </div>

      {/* Bottom row: 7 Days Dots (T2 - CN) - Trượt mở êm ru khi mở rộng */}
      <div
        className={cn(
          "overflow-hidden whitespace-nowrap transition-all duration-300 ease-out",
          !isCollapsed
            ? "max-h-14 opacity-100 pt-2.5 px-0.5 delay-100"
            : "max-h-0 opacity-0 pt-0 px-0 pointer-events-none"
        )}
      >
        <div className="flex items-center justify-between">
          {streak.weeklyDays.map((day, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  "w-2 h-2 rounded-full transition-all",
                  day.completed
                    ? "bg-amber-500 shadow-sm shadow-amber-500/50"
                    : "bg-slate-200 dark:bg-slate-700"
                )}
              />
              <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400">
                {day.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

