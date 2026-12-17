"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  Download,
  Check,
  Calendar,
  RefreshCw,
} from "lucide-react";
import { AdminDashboardPeriod } from "@/types/admin-dashboard";

interface AnalyticsHeaderProps {
  period?: AdminDashboardPeriod;
  onExport?: () => void;
  onFilterChange?: (period: AdminDashboardPeriod) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
  canExport?: boolean;
}

const PERIOD_OPTIONS: { value: AdminDashboardPeriod; label: string }[] = [
  { value: "today", label: "Hôm nay" },
  { value: "week", label: "Tuần này" },
  { value: "month", label: "Tháng này" },
  { value: "quarter", label: "Quý này" },
  { value: "year", label: "Năm nay" },
];

export function AnalyticsHeaderActions({
  period = "month",
  onExport,
  onFilterChange,
  onRefresh,
  isLoading = false,
  canExport = true,
}: AnalyticsHeaderProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);

  const activeLabel =
    PERIOD_OPTIONS.find((opt) => opt.value === period)?.label ?? "Tháng này";

  const handleSelectPeriod = (nextPeriod: AdminDashboardPeriod) => {
    setIsDropdownOpen(false);
    onFilterChange?.(nextPeriod);
  };

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {/* Time Period Selector Dropdown */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsDropdownOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>{activeLabel}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
              isDropdownOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {isDropdownOpen && (
          <div className="absolute right-0 mt-1.5 w-40 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-20 animate-in fade-in zoom-in-95">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSelectPeriod(opt.value)}
                className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between transition-colors ${
                  period === opt.value
                    ? "font-semibold text-[#5B8267] dark:text-[#b5dec0] bg-[#5B8267]/10 dark:bg-[#5B8267]/25"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <span>{opt.label}</span>
                {period === opt.value && (
                  <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Refresh Button */}
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
          title="Tải lại dữ liệu doanh thu mới nhất"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${
              isLoading
                ? "animate-spin text-[#5B8267] dark:text-[#b5dec0]"
                : "text-slate-500"
            }`}
          />
          <span>{isLoading ? "Đang tải..." : "Làm mới"}</span>
        </button>
      )}

      {/* Export Button */}
      <button
        type="button"
        onClick={onExport}
        disabled={isLoading || !canExport}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-slate-500" />
        <span>Xuất file</span>
      </button>
    </div>
  );
}
