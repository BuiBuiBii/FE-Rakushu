"use client";

import React from "react";
import { RefreshCw } from "lucide-react";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { cn } from "@/lib/utils";

interface MaterialsHeaderProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function MaterialsHeader({
  onRefresh,
  isRefreshing = false,
}: MaterialsHeaderProps) {
  return (
    <div className="pt-1 pb-1">
      <AdminBreadcrumb
        items={[
          { label: "Kho học liệu", href: "/admin/materials" },
          { label: "Thống kê & Phân tích" },
        ]}
        rightSlot={
          onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
              title="Tải lại số liệu thống kê học liệu mới nhất"
            >
              <RefreshCw
                className={cn(
                  "w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]",
                  isRefreshing && "animate-spin"
                )}
              />
              <span>{isRefreshing ? "Đang tải..." : "Làm mới"}</span>
            </button>
          ) : undefined
        }
      />
    </div>
  );
}
