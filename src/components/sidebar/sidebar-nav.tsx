"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Layers,
  ListVideo,
  BrainCircuit,
  History,
  AlertCircle,
  FolderKanban,
  Users2,
  BarChart3,
} from "lucide-react";
import { NavItem } from "@/types/sidebar";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  isCollapsed: boolean;
}

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  {
    id: "video_library",
    label: "Kho Video",
    subtitle: "Thư viện bài học",
    href: "/video_library",
    icon: Layers,
    badge: {
      text: "50+ VIDEO",
      variant: "pill",
    },
  },
  {
    id: "my-videos",
    label: "Video đã nhập",
    subtitle: "Quản lý & xử lý AI",
    href: "/my-videos",
    icon: ListVideo,
  },
  {
    id: "my-series",
    label: "Series bài học",
    subtitle: "Chuỗi video của tôi",
    href: "/my-series",
    icon: FolderKanban,
  },
  {
    id: "shadowing",
    label: "Luyện nói nhóm",
    subtitle: "Shadowing theo vai",
    href: "/shadowing",
    icon: Users2,
    badge: {
      text: "MỚI",
      variant: "pill",
    },
  },
  {
    id: "history",
    label: "Lịch sử đã xem",
    subtitle: "Từ vựng đã chạm",
    href: "/history",
    icon: History,
  },
  {
    id: "srs-hub",
    label: "Ôn tập",
    subtitle: "Trung tâm Ôn tập",
    href: "/srs",
    icon: BrainCircuit,
  },
  {
    id: "srs-history",
    label: "Lịch sử làm bài",
    subtitle: "Quiz & Flashcard",
    href: "/srs/history",
    icon: History,
  },
  {
    id: "statistics",
    label: "Thống kê",
    subtitle: "Tiến độ & SRS",
    href: "/statistics",
    icon: BarChart3,
  },
  {
    id: "issues",
    label: "Báo cáo sự cố",
    subtitle: "Góp ý & Hỗ trợ",
    href: "/issues",
    icon: AlertCircle,
  },
];

export function SidebarNav({ isCollapsed }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav className="w-full flex flex-col gap-1 py-1">
      {SIDEBAR_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        // Active state with precise routing for sub-features
        const isActive = (() => {
          if (item.href === "/video_library") {
            return (
              pathname === "/video_library" ||
              pathname === "/" ||
              pathname.startsWith("/video_library/")
            );
          }
          if (item.href === "/srs") {
            return (
              (pathname === "/srs" || pathname.startsWith("/srs/")) &&
              !pathname.startsWith("/srs/history")
            );
          }
          return pathname === item.href || pathname.startsWith(item.href + "/");
        })();

        return (
          <Link
            key={item.id}
            href={item.href}
            className={cn(
              "group relative flex items-center h-11 rounded-2xl transition-colors duration-200 overflow-hidden",
              isActive
                ? "bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/25"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/60"
            )}
            title={isCollapsed ? item.label : undefined}
          >
            {/* Fixed Icon container (luôn cố định vị trí, không nhảy khi mở/đóng) */}
            <div className="w-11 h-11 flex items-center justify-center shrink-0 relative">
              <Icon
                className={cn(
                  "w-5 h-5 shrink-0 transition-colors",
                  isActive
                    ? "text-white"
                    : "text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white"
                )}
              />

              {/* Chấm badge nhỏ khi đang thu gọn */}
              {item.badge && isCollapsed && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#0e161e]" />
              )}
            </div>

            {/* Chữ và Badge mở rộng (whitespace-nowrap khóa cứng dòng ngang) */}
            <div
              className={cn(
                "flex items-center justify-between flex-1 min-w-0 pr-3 whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
                !isCollapsed
                  ? "opacity-100 max-w-[210px] translate-x-0 ml-1 pointer-events-auto delay-75"
                  : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
              )}
            >
              <span className="text-sm font-semibold truncate select-none">
                {item.label}
              </span>

              {/* Badges khi mở rộng */}
              {item.badge && (
                <div className="shrink-0 ml-2">
                  {item.badge.variant === "pill" ? (
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-wider uppercase",
                        isActive
                          ? "bg-white/20 text-white backdrop-blur-sm"
                          : "bg-amber-500/10 text-amber-700 border border-amber-500/25 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                      )}
                    >
                      {item.badge.text}
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase",
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-sky-500/10 text-sky-700 border border-sky-500/20 dark:bg-[#182834] dark:text-sky-300 dark:border-slate-700"
                      )}
                    >
                      {item.badge.text}
                    </span>
                  )}
                </div>
              )}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}

