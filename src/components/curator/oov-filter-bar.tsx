"use client";

import React from "react";
import { Search, X, SlidersHorizontal, ArrowUpDown } from "lucide-react";
import { OovFilterState, OovStatus, OovConfidenceLevel } from "@/types/curator";
import { cn } from "@/lib/utils";

interface OovFilterBarProps {
  filterState: OovFilterState;
  onFilterChange: (newState: Partial<OovFilterState>) => void;
  statusCounts: {
    all: number;
    pending: number;
    in_review: number;
    approved: number;
    rejected: number;
  };
}

export function OovFilterBar({
  filterState,
  onFilterChange,
  statusCounts,
}: OovFilterBarProps) {
  const statusTabs: { id: "all" | OovStatus; label: string; count: number }[] = [
    { id: "all", label: "Tất cả", count: statusCounts.all },
    { id: "pending", label: "Chờ thẩm định", count: statusCounts.pending },
    { id: "in_review", label: "Đang xem xét", count: statusCounts.in_review },
    { id: "approved", label: "Đã duyệt", count: statusCounts.approved },
    { id: "rejected", label: "Đã từ chối", count: statusCounts.rejected },
  ];

  return (
    <div className="flex flex-col gap-3.5 bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4 transition-colors">
      {/* Top row: Search input + Confidence dropdown + Sort dropdown */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {/* Search Bar */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
          <input
            type="text"
            value={filterState.searchQuery}
            onChange={(e) => onFilterChange({ searchQuery: e.target.value })}
            placeholder="Tìm theo Kanji, Hiragana, Romaji hoặc tên Video..."
            className="w-full h-11 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] transition-all"
          />
          {filterState.searchQuery && (
            <button
              onClick={() => onFilterChange({ searchQuery: "" })}
              aria-label="Xóa nội dung tìm kiếm"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dropdowns Row */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Confidence Filter */}
          <div className="relative flex items-center">
            <SlidersHorizontal className="absolute left-3 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select
              value={filterState.confidence}
              onChange={(e) =>
                onFilterChange({
                  confidence: e.target.value as "all" | OovConfidenceLevel,
                })
              }
              aria-label="Lọc theo độ tin cậy AI"
              className="h-11 pl-8 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] appearance-none cursor-pointer transition-colors"
            >
              <option value="all">Mọi độ tin cậy AI</option>
              <option value="high">Tin cậy cao (&gt; 85%)</option>
              <option value="medium">Nghi vấn (60 - 85%)</option>
              <option value="low">Rủi ro lỗi ASR (&lt; 60%)</option>
            </select>
            <div className="absolute right-3 pointer-events-none text-slate-400 text-[10px]">
              ▼
            </div>
          </div>

          {/* Sort By Dropdown */}
          <div className="relative flex items-center">
            <ArrowUpDown className="absolute left-3 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select
              value={filterState.sortBy}
              onChange={(e) =>
                onFilterChange({
                  sortBy: e.target.value as OovFilterState["sortBy"],
                })
              }
              aria-label="Sắp xếp danh sách"
              className="h-11 pl-8 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] appearance-none cursor-pointer transition-colors"
            >
              <option value="date_desc">Mới phát hiện nhất</option>
              <option value="confidence_desc">Độ tin cậy cao nhất</option>
              <option value="frequency_desc">Tần suất xuất hiện nhiều nhất</option>
            </select>
            <div className="absolute right-3 pointer-events-none text-slate-400 text-[10px]">
              ▼
            </div>
          </div>
        </div>
      </div>

      {/* Bottom row: Status Filter Pill Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100 dark:border-slate-800/80">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 hidden sm:inline">
          Trạng thái:
        </span>
        {statusTabs.map((tab) => {
          const isActive = filterState.status === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onFilterChange({ status: tab.id })}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 min-h-[36px]",
                isActive
                  ? "bg-[#5B8267] text-white shadow-sm shadow-[#5B8267]/20"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none",
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
