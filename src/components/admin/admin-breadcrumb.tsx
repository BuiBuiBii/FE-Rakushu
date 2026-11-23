"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

export interface AdminBreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface AdminBreadcrumbProps {
  items: AdminBreadcrumbItem[];
  rightSlot?: React.ReactNode;
}

export function AdminBreadcrumb({ items, rightSlot }: AdminBreadcrumbProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap"
      >
        <Link
          href="/admin"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Admin</span>
        </Link>

        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <React.Fragment key={`${item.label}-${idx}`}>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {item.onClick && !isLast ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0 cursor-pointer"
                >
                  {item.label}
                </button>
              ) : item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {item.label}
                </span>
              )}
            </React.Fragment>
          );
        })}
      </nav>

      {rightSlot && (
        <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-auto shrink-0">
          {rightSlot}
        </div>
      )}
    </div>
  );
}
