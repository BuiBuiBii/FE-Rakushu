"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, History } from "lucide-react";
import {
  SRS_SUB_NAV_ITEMS,
  SidebarIconKey,
  isNavItemActive,
} from "@/lib/sidebar-nav-config";
import { markSrsInternalNavigation } from "@/lib/srs-page-size-cache";
import { cn } from "@/lib/utils";

const SUB_NAV_ICONS: Partial<
  Record<SidebarIconKey, React.ComponentType<{ className?: string }>>
> = {
  bookOpen: BookOpen,
  history: History,
};

interface SrsSubNavProps {
  className?: string;
}

export function SrsSubNav({ className }: SrsSubNavProps) {
  const pathname = usePathname() || "";

  return (
    <nav
      aria-label="Điều hướng Ôn tập SRS"
      className={cn(
        "inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-white dark:bg-[#121922] border border-slate-200/80 dark:border-slate-700/70 shadow-2xs w-fit",
        className
      )}
    >
      {SRS_SUB_NAV_ITEMS.map((item) => {
        const Icon = SUB_NAV_ICONS[item.iconKey] ?? BookOpen;
        const active = isNavItemActive(item.href, pathname);

        return (
          <Link
            key={item.id}
            href={item.href}
            onClick={() => markSrsInternalNavigation()}
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all",
              active
                ? "bg-[#5B8267] text-white shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70"
            )}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
