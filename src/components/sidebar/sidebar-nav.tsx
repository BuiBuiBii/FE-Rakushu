"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Layers,
  BookOpen,
  BarChart2,
  Tv,
} from "lucide-react";
import { NavItem } from "@/types/sidebar";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  isCollapsed: boolean;
}

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  {
    id: "home",
    label: "Trang chủ",
    subtitle: "Bảng điều khiển chính",
    href: "/",
    icon: Home,
  },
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
    id: "flashcards",
    label: "Flashcards & Sách",
    subtitle: "SRS & Ngữ pháp",
    href: "/srs/flashcards",
    icon: BookOpen,
    badge: {
      text: "12 CẦN ÔN",
      variant: "circle",
    },
  },
  {
    id: "stats",
    label: "Tiến độ & Thống kê",
    subtitle: "Báo cáo học tập",
    href: "/profile",
    icon: BarChart2,
  },
  {
    id: "practice_video",
    label: "Luyện xem Video",
    subtitle: "Phụ đề tương tác",
    href: "/watch/demo",
    icon: Tv,
  },
];

export function SidebarNav({ isCollapsed }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1.5 py-3">
      {SIDEBAR_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        // Active if exact match or on video_library
        const isActive =
          item.href === "/"
            ? pathname === "/" || pathname === ""
            : pathname.startsWith(item.href);

        if (isCollapsed) {
          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "group relative flex items-center justify-center w-12 h-12 mx-auto rounded-2xl transition-all duration-200",
                isActive
                  ? "bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/30"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/80"
              )}
              title={`${item.label} - ${item.subtitle}`}
            >
              <Icon className="w-5 h-5" />

              {/* Tooltip on hover for collapsed view */}
              <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg shadow-xl border border-slate-700 opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                {item.label}
              </div>
            </Link>
          );
        }

        return (
          <Link
            key={item.id}
            href={item.href}
            className={cn(
              "flex items-center justify-between px-3.5 py-3 rounded-2xl transition-all duration-200 group",
              isActive
                ? "bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/25"
                : "text-slate-300 hover:text-white hover:bg-slate-800/60"
            )}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <Icon
                className={cn(
                  "w-5 h-5 shrink-0 transition-colors",
                  isActive ? "text-white" : "text-slate-400 group-hover:text-white"
                )}
              />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-bold tracking-tight truncate">
                  {item.label}
                </span>
                <span
                  className={cn(
                    "text-[11px] font-medium truncate",
                    isActive ? "text-emerald-100/90" : "text-slate-400"
                  )}
                >
                  {item.subtitle}
                </span>
              </div>
            </div>

            {/* Badges */}
            {item.badge && (
              <div className="shrink-0 ml-2">
                {item.badge.variant === "pill" ? (
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-wider uppercase",
                      isActive
                        ? "bg-white/20 text-white backdrop-blur-sm"
                        : "bg-slate-800 text-slate-300 border border-slate-700"
                    )}
                  >
                    {item.badge.text}
                  </span>
                ) : (
                  <div
                    className={cn(
                      "w-9 h-9 rounded-full flex flex-col items-center justify-center text-center p-0.5 transition-colors",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-[#182834] text-slate-300 border border-slate-700"
                    )}
                  >
                    <span className="text-[8px] font-black uppercase leading-tight">
                      12 CẦN
                    </span>
                    <span className="text-[7px] font-bold text-slate-400 leading-tight">
                      ÔN
                    </span>
                  </div>
                )}
              </div>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

