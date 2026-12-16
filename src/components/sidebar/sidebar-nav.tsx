"use client";

import React, { useEffect, useState } from "react";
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
  BookOpen,
  ChevronDown,
} from "lucide-react";
import { NavChildItem, NavGroupSection, NavItem } from "@/types/sidebar";
import {
  SIDEBAR_NAV_GROUPS,
  SidebarIconKey,
  SidebarNavChildConfig,
  SidebarNavItemConfig,
  isNavItemActive,
  isSrsGroupActive,
} from "@/lib/sidebar-nav-config";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  isCollapsed: boolean;
}

const SIDEBAR_ICON_MAP: Record<
  SidebarIconKey,
  React.ComponentType<{ className?: string }>
> = {
  layers: Layers,
  listVideo: ListVideo,
  folderKanban: FolderKanban,
  history: History,
  brainCircuit: BrainCircuit,
  bookOpen: BookOpen,
  users2: Users2,
  barChart3: BarChart3,
  alertCircle: AlertCircle,
};

function toNavChild(cfg: SidebarNavChildConfig): NavChildItem {
  return {
    id: cfg.id,
    label: cfg.label,
    subtitle: cfg.subtitle,
    href: cfg.href,
    icon: SIDEBAR_ICON_MAP[cfg.iconKey] ?? Layers,
  };
}

function toNavItem(cfg: SidebarNavItemConfig): NavItem {
  return {
    id: cfg.id,
    label: cfg.label,
    subtitle: cfg.subtitle,
    href: cfg.href,
    icon: SIDEBAR_ICON_MAP[cfg.iconKey] ?? Layers,
    children: cfg.children?.map(toNavChild),
  };
}

const RESOLVED_NAV_GROUPS: NavGroupSection[] = SIDEBAR_NAV_GROUPS.map((group) => ({
  id: group.id,
  label: group.label,
  items: group.items.map(toNavItem),
}));

export const SIDEBAR_NAV_ITEMS: NavItem[] = RESOLVED_NAV_GROUPS.flatMap(
  (group) => group.items
);

export function SidebarNav({ isCollapsed }: SidebarNavProps) {
  const pathname = usePathname() || "";
  const srsRouteActive = isSrsGroupActive(pathname);
  const [isSrsExpanded, setIsSrsExpanded] = useState<boolean>(srsRouteActive);

  useEffect(() => {
    if (srsRouteActive) {
      setIsSrsExpanded(true);
    }
  }, [srsRouteActive]);

  return (
    <nav className="w-full flex flex-col gap-1 py-1">
      {RESOLVED_NAV_GROUPS.map((group, groupIndex) => (
        <div key={group.id} className="space-y-1">
          {isCollapsed ? (
            groupIndex > 0 && (
              <div
                aria-hidden="true"
                className="my-1.5 mx-auto w-5 h-px bg-slate-200 dark:bg-slate-800"
              />
            )
          ) : (
            <div
              className={cn(
                "px-3 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 select-none whitespace-nowrap overflow-hidden",
                groupIndex > 0 ? "pt-2.5" : "pt-0.5"
              )}
            >
              {group.label}
            </div>
          )}

          {group.items.map((item) => {
            const Icon = item.icon;
            const hasChildren = Boolean(item.children && item.children.length > 0);

            if (hasChildren) {
              const parentActive = isSrsGroupActive(pathname);

              if (isCollapsed) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={cn(
                      "group relative flex items-center h-11 rounded-2xl transition-colors duration-200 overflow-hidden",
                      parentActive
                        ? "bg-[#5B8267] dark:bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/25 dark:shadow-[#5B8267]/35 dark:ring-1 dark:ring-[#a3c4ad]/45"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/60"
                    )}
                    title={item.label}
                  >
                    <div className="w-11 h-11 flex items-center justify-center shrink-0">
                      <Icon
                        className={cn(
                          "w-5 h-5 shrink-0 transition-colors",
                          parentActive
                            ? "text-white"
                            : "text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white"
                        )}
                      />
                    </div>
                  </Link>
                );
              }

              return (
                <div key={item.id} className="space-y-1">
                  <div
                    className={cn(
                      "group flex items-center h-11 rounded-2xl transition-colors duration-200 overflow-hidden",
                      parentActive
                        ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/60"
                    )}
                  >
                    <Link
                      href={item.href}
                      className="flex items-center flex-1 min-w-0 h-full"
                    >
                      <div className="w-11 h-11 flex items-center justify-center shrink-0">
                        <Icon
                          className={cn(
                            "w-5 h-5 shrink-0 transition-colors",
                            parentActive
                              ? "text-[#5B8267] dark:text-[#b5dec0]"
                              : "text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white"
                          )}
                        />
                      </div>
                      <span className="text-sm font-semibold truncate select-none ml-1">
                        {item.label}
                      </span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => setIsSrsExpanded((prev) => !prev)}
                      aria-expanded={isSrsExpanded}
                      aria-label="Mở rộng hoặc thu gọn menu Ôn tập SRS"
                      className="w-8 h-8 mr-1.5 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0"
                    >
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 transition-transform duration-200",
                          isSrsExpanded && "rotate-180"
                        )}
                      />
                    </button>
                  </div>

                  {isSrsExpanded && (
                    <div className="ml-5 pl-2.5 border-l-2 border-slate-200 dark:border-slate-700/80 space-y-1">
                      {item.children!.map((child) => {
                        const ChildIcon = child.icon;
                        const childActive = isNavItemActive(child.href, pathname);

                        return (
                          <Link
                            key={child.id}
                            href={child.href}
                            className={cn(
                              "flex items-center gap-2.5 h-9 px-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap overflow-hidden",
                              childActive
                                ? "bg-[#5B8267] text-white shadow-xs"
                                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
                            )}
                          >
                            <ChildIcon
                              className={cn(
                                "w-4 h-4 shrink-0",
                                childActive
                                  ? "text-white"
                                  : "text-slate-400 dark:text-slate-400"
                              )}
                            />
                            <span className="truncate select-none">
                              {child.label}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const isActive = isNavItemActive(item.href, pathname);
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "group relative flex items-center h-11 rounded-2xl transition-colors duration-200 overflow-hidden",
                  isActive
                    ? "bg-[#5B8267] dark:bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/25 dark:shadow-[#5B8267]/35 dark:ring-1 dark:ring-[#a3c4ad]/45"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/60"
                )}
                title={isCollapsed ? item.label : undefined}
              >
                <div className="w-11 h-11 flex items-center justify-center shrink-0 relative">
                  <Icon
                    className={cn(
                      "w-5 h-5 shrink-0 transition-colors",
                      isActive
                        ? "text-white"
                        : "text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white"
                    )}
                  />
                </div>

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
                </div>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
