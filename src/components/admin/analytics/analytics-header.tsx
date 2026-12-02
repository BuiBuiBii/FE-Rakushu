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
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { showTopToast } from "@/lib/toast-helper";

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
    <AdminBreadcrumb
      items={[{ label: "Chỉ số & Doanh thu" }]}
      rightSlot={
        <div className="flex items-center gap-3 flex-wrap">
          {/* Time Period Selector Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
                        ? "font-semibold text-[#5B8267] dark:text-[#b5dec0] bg-[#5B8267]/10 dark:bg-[#5B8267]/25"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span>{p}</span>
                    {selectedPeriod === p && <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />}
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
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#5B8267] dark:text-[#b5dec0]" : "text-slate-500"}`} />
              <span>{isLoading ? "Đang tải..." : "Làm mới"}</span>
            </button>
          )}

          {/* Export Button */}
          <button
            type="button"
            onClick={() => {
              if (onExport) onExport();
              else showTopToast("Đã xuất báo cáo số liệu doanh thu định dạng CSV.", "success");
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Xuất file</span>
          </button>

          {/* Filter Button - in brand green */}
          <button
            type="button"
            onClick={() => setShowFilterActive(!showFilterActive)}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-semibold shadow-sm shadow-[#5B8267]/25 transition-colors cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5 text-white" />
            <span>Bộ lọc</span>
          </button>
        </div>
      }
    />
  );
}

