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
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isPinned, setIsPinned] = useState<boolean>(false);

  // Khi hover hoặc khi người dùng chủ động ghim (pin) mở
  const isExpanded = isPinned || isHovered;
  const isCollapsed = !isExpanded;

  return (
    <div className="relative shrink-0 select-none">
      {/* 1. Fixed Spacer giữ chiều rộng cố định vĩnh viễn (80px) trong luồng document
             -> Đảm bảo nội dung trang (video, cards) KHÔNG BAO GIỜ bị co giãn hoặc giật layout khi mở/đóng sidebar */}
      <div className="w-20 h-screen hidden md:block" />

      {/* Backdrop mờ nhẹ khi mở rộng trên mobile */}
      {isExpanded && (
        <div
          onClick={() => {
            setIsPinned(false);
            setIsHovered(false);
          }}
          className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-40 md:hidden animate-in fade-in duration-200"
        />
      )}

      {/* 2. Floating Sidebar: Nền sáng Light mode, mở rộng dạng Overlay nổi lên trên trang, chuẩn 60fps */}
      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={cn(
          "fixed top-0 left-0 h-screen flex flex-col justify-between bg-white dark:bg-[#0e161e] border-r border-slate-200/90 dark:border-slate-800/80 transition-[width,box-shadow] duration-300 ease-out z-50 overflow-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden p-3.5",
          isExpanded
            ? "w-[280px] shadow-xl shadow-slate-300/40 dark:shadow-2xl dark:shadow-black/80 ring-1 ring-slate-200/80 dark:ring-slate-800/90 translate-x-0"
            : "w-20 shadow-none -translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex flex-col w-full">
          {/* 1. Header (Logo, Brand Name, Toggle) */}
          <SidebarHeader
            isCollapsed={isCollapsed}
            onToggleCollapse={() => setIsPinned((prev) => !prev)}
          />

          {/* 2. Streak Widget (Chuỗi học tập 7 ngày, T2-CN) */}
          <SidebarStreak streak={MOCK_SIDEBAR_STREAK} isCollapsed={isCollapsed} />

          {/* 3. Navigation List (Trang chủ, Kho Video, Flashcards...) */}
          <SidebarNav isCollapsed={isCollapsed} />
        </div>

        {/* 4. Bottom VIP Pro Upgrade Card */}
        <SidebarVipCard isCollapsed={isCollapsed} />
      </aside>
    </div>
  );
}

