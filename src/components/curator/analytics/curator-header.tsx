"use client";

import React from "react";
import { Clock, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { CuratorPeriodDays } from "@/types/curator-analytics";
import { cn } from "@/lib/utils";

interface CuratorHeaderProps {
  periodDays: CuratorPeriodDays;
  onPeriodChange: (days: CuratorPeriodDays) => void;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  isMockMode?: boolean;
}

const PERIOD_OPTIONS: Array<{ value: CuratorPeriodDays; label: string }> = [
  { value: 7, label: "7 ngày" },
  { value: 30, label: "30 ngày" },
  { value: 90, label: "90 ngày" },
];

export function CuratorHeader({
  periodDays,
  onPeriodChange,
  isRefreshing = false,
  onRefresh,
  isMockMode = false,
}: CuratorHeaderProps) {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pb-1">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#2D3436] dark:text-slate-100 leading-tight">
            Thống kê số liệu kiểm định
          </h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5B8267]/15 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#7da78c] border border-[#5B8267]/25">
            <ShieldCheck className="w-3.5 h-3.5" />
            Curator Portal
          </span>
          {isMockMode && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700">
              Dữ liệu mô phỏng
            </span>
          )}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
          Thống kê tiến độ kiểm duyệt phụ đề Whisper, xử lý phản hồi báo cáo học viên, cân chỉnh AI Shadowing và chuẩn hóa ngân hàng câu hỏi SRS.
        </p>
      </div>

      {/* Period Filter + Refresh Button */}
      <div className="flex items-center gap-2 self-start lg:self-center">
        <div
          role="group"
          aria-label="Chọn khoảng thời gian thống kê kiểm định"
          className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 shadow-sm"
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
            aria-label="Làm mới dữ liệu điều hành"
            title="Làm mới dữ liệu"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/40 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
          </button>
        )}
      </div>
    </header>
  );
}
