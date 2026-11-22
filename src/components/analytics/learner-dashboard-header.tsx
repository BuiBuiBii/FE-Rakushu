"use client";

import React from "react";
import { Clock, RefreshCw } from "lucide-react";
import {
  AnalyticsPeriodDays,
  LearnerProfileGoalDto,
} from "@/types/learner-analytics";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface LearnerDashboardHeaderProps {
  periodDays: AnalyticsPeriodDays;
  onPeriodChange: (days: AnalyticsPeriodDays) => void;
  profile: LearnerProfileGoalDto | null;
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
  profile,
  isRefreshing = false,
  onRefresh,
}: LearnerDashboardHeaderProps) {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pb-1">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#2D3436] dark:text-slate-100 leading-tight">
            Trang thống kê
          </h1>
          {profile?.levelCode && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5B8267]/10 text-[#476852] dark:bg-emerald-950/60 dark:text-emerald-300 border border-[#5B8267]/25">
              Mục tiêu {profile.levelCode}
            </span>
          )}
        </div>

        {/* Daily Goal pill directly from Backend Profile */}
        {profile && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-[#111923] border border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-default">
                  <Clock className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                  <span className="tabular-nums">
                    Mục tiêu: {profile.dailyLearningMinutes} phút/ngày
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="font-semibold">Thiết lập từ hồ sơ cá nhân</p>
                <p className="text-slate-300 mt-0.5">
                  Thời lượng mỗi phiên: {profile.sessionDurationMinutes} phút
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>

      {/* Period Filter + Refresh */}
      <div className="flex items-center gap-2 self-start lg:self-center">
        <div
          role="group"
          aria-label="Chọn khoảng thời gian thống kê"
          className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/90 dark:border-slate-800 shadow-sm"
        >
          {PERIOD_OPTIONS.map((opt) => {
            const active = periodDays === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onPeriodChange(opt.value)}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap",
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
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/40 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
          </button>
        )}
      </div>
    </header>
  );
}
