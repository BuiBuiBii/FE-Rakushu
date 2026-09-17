"use client";

import React, { useState } from "react";
import { SidebarHeader } from "./sidebar-header";
import { SidebarStreak } from "./sidebar-streak";
import { SidebarNav } from "./sidebar-nav";
import { SidebarVipCard } from "./sidebar-vip-card";
import { SidebarStreak as SidebarStreakType } from "@/types/sidebar";
import { cn } from "@/lib/utils";

const MOCK_SIDEBAR_STREAK: SidebarStreakType = {
  daysCount: 7,
  isActive: true,
  weeklyDays: [
    { label: "T2", completed: true },
    { label: "T3", completed: true },
    { label: "T4", completed: true },
    { label: "T5", completed: true },
    { label: "T6", completed: true },
    { label: "T7", completed: true },
    { label: "CN", completed: true },
  ],
};

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(true);

  return (
    <aside
      onMouseEnter={() => setIsCollapsed(false)}
      onMouseLeave={() => setIsCollapsed(true)}
      className={cn(
        "h-screen sticky top-0 flex flex-col justify-between shrink-0 bg-[#0e161e] border-r border-slate-800/80 transition-all duration-300 z-40 select-none overflow-y-auto no-scrollbar",
        isCollapsed ? "w-20 px-2 py-4" : "w-[272px] p-3.5"
      )}
    >
      <div className="flex flex-col">
        {/* 1. Header (Logo, Brand Name, Collapse Toggle) */}
        <SidebarHeader
          isCollapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        />

        {/* 2. Streak Widget (Chuỗi học tập 7 ngày, T2-CN) */}
        <SidebarStreak streak={MOCK_SIDEBAR_STREAK} isCollapsed={isCollapsed} />

        {/* 3. Navigation List (Trang chủ, Kho Video, Flashcards...) */}
        <SidebarNav isCollapsed={isCollapsed} />
      </div>

      {/* 4. Bottom VIP Pro Upgrade Card */}
      <SidebarVipCard isCollapsed={isCollapsed} />
    </aside>
  );
}

