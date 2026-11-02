"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  Download,
  Filter,
  Check,
  Calendar,
  RefreshCw,
} from "lucide-react";

interface AnalyticsHeaderProps {
  onExport?: () => void;
  onFilterChange?: (period: string) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
}

export function AnalyticsHeader({
  onExport,
  onFilterChange,
  onRefresh,
  isLoading = false,
}: AnalyticsHeaderProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("Tháng này");
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [showFilterActive, setShowFilterActive] = useState<boolean>(false);

  const periods = ["Hôm nay", "Tuần này", "Tháng này", "Quý này", "Năm nay"];

  const handleSelectPeriod = (p: string) => {
    setSelectedPeriod(p);
    setIsDropdownOpen(false);
    onFilterChange?.(p);
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Title & Subtitle */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Tổng quan doanh số
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-normal">
          Báo cáo tóm tắt doanh số, học viên mới và hoạt động đăng ký gói học
        </p>
      </div>

      {/* Action Controls matching reference image */}
      <div className="flex items-center gap-3 self-start md:self-auto flex-wrap">
        {/* Time Period Selector Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{selectedPeriod}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 mt-1.5 w-40 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-20 animate-in fade-in zoom-in-95">
              {periods.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleSelectPeriod(p)}
                  className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between transition-colors ${
                    selectedPeriod === p
                      ? "font-semibold text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <span>{p}</span>
                  {selectedPeriod === p && <Check className="w-3.5 h-3.5 text-[#5B8267]" />}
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
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
            title="Tải lại dữ liệu doanh thu mới nhất"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#5B8267]" : "text-slate-500"}`} />
            <span>Làm mới</span>
          </button>
        )}

        {/* Export Button */}
        <button
          type="button"
          onClick={() => {
            if (onExport) onExport();
            else alert("Đã xuất báo cáo số liệu doanh thu định dạng CSV.");
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          <span>Xuất file</span>
        </button>

        {/* Filter Button - in brand green */}
        <button
          type="button"
          onClick={() => setShowFilterActive(!showFilterActive)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-semibold shadow-sm shadow-[#5B8267]/25 transition-colors"
        >
          <Filter className="w-3.5 h-3.5 text-white" />
          <span>Bộ lọc</span>
        </button>
      </div>
    </div>
  );
}

