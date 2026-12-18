"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Home, RefreshCw } from "lucide-react";
import { AnalyticsPeriodDays } from "@/types/learner-analytics";
import { cn } from "@/lib/utils";

interface LearnerDashboardHeaderProps {
  periodDays: AnalyticsPeriodDays;
  onPeriodChange: (days: AnalyticsPeriodDays) => void;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}

const PERIOD_OPTIONS: Array<{ value: AnalyticsPeriodDays; label: string }> = [
  { value: 7, label: "7 ngày" },
  { value: 30, label: "30 ngày" },
  { value: 90, label: "90 ngày" },
];

export function LearnerDashboardHeader({
  periodDays,
  onPeriodChange,
  isRefreshing = false,
  onRefresh,
}: LearnerDashboardHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 pb-1">
      {/* Project Standard Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
      >
        <Link
          href="/video_library"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#88be96] transition-colors font-medium"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Kho video</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-[#5B8267] dark:text-[#88be96]">
          Thống kê
        </span>
      </nav>

      {/* Period Filter + Refresh */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Chọn khoảng thời gian bài kiểm tra và luyện nói"
          className="inline-flex flex-wrap items-center p-1 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/90 dark:border-slate-800 shadow-sm"
        >
            <span className="px-2 text-xs text-slate-500 dark:text-slate-400">Bài kiểm tra &amp; Luyện nói</span>
          {PERIOD_OPTIONS.map((opt) => {
            const active = periodDays === opt.value;
            return (
              <button
                key={opt.value}
                aria-pressed={active}
                type="button"
                onClick={() => onPeriodChange(opt.value)}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer",
                  active
                    ? "bg-[#5B8267] text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-[#2D3436] dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Làm mới dữ liệu thống kê"
            title="Làm mới dữ liệu"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 h-9 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/90 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/40 transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
          >
            <RefreshCw className={cn("w-3.5 h-3.5 text-[#5B8267]", isRefreshing && "animate-spin")} />
            <span className="hidden sm:inline">
              {isRefreshing ? "Đang tải..." : "Làm mới"}
            </span>
          </button>
        )}
      </div>
    </header>
  );
}
