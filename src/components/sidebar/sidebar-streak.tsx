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
  if (isCollapsed) {
    return (
      <div className="flex justify-center my-2">
        <div
          className="flex flex-col items-center justify-center p-2 rounded-2xl bg-[#15202b] border border-slate-800 hover:border-slate-700 transition-colors shadow-sm cursor-pointer group"
          title={`Chuỗi học tập: ${streak.daysCount} ngày liên tiếp`}
        >
          <div className="w-7 h-7 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500">
            <Flame className="w-4 h-4 fill-amber-500" />
          </div>
          <span className="text-[10px] font-bold text-sky-400 mt-0.5">
            {streak.daysCount}d
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="my-2 p-3.5 rounded-2xl bg-[#15202b] border border-slate-800/80 shadow-sm">
      {/* Top row: Title, Subtitle, Active Badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shadow-inner">
            <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white leading-tight">
              Chuỗi học tập
            </h4>
            <p className="text-[11px] font-medium text-sky-400 flex items-center gap-1">
              <span>{streak.daysCount} ngày liên tiếp</span>
              <span>🔥</span>
            </p>
          </div>
        </div>

        {streak.isActive && (
          <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-wider bg-sky-500/15 text-sky-400 border border-sky-500/30 uppercase">
            ACTIVE
          </span>
        )}
      </div>

      {/* Bottom row: 7 Days Dots (T2 - CN) */}
      <div className="flex items-center justify-between pt-3 px-1">
        {streak.weeklyDays.map((day, idx) => (
          <div key={idx} className="flex flex-col items-center gap-1.5">
            <span
              className={cn(
                "w-2 h-2 rounded-full transition-all",
                day.completed
                  ? "bg-amber-500 shadow-sm shadow-amber-500"
                  : "bg-slate-700"
              )}
            />
            <span className="text-[10px] font-semibold text-slate-400">
              {day.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

