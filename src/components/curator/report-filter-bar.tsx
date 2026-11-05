"use client";

import React from "react";
import { Search, X, ChevronDown, Filter } from "lucide-react";
import { ReportFilterState } from "@/types/curator";

interface ReportFilterBarProps {
  filterState: ReportFilterState;
  onFilterChange: (newState: Partial<ReportFilterState>) => void;
}

const TARGET_OPTIONS = [
  { value: "all", label: "Tất cả" },
  { value: "BankQuestion", label: "Ngân hàng câu hỏi" },
  { value: "LearningUnit", label: "Đơn vị học" },
  { value: "Meaning", label: "Từ vựng & Ý nghĩa" },
  { value: "Video", label: "Video bài học" },
];

const CATEGORY_OPTIONS = [
  { value: "all", label: "Tất cả" },
  { value: "WrongAnswerKey", label: "Đáp án sai" },
  { value: "IncorrectMatching", label: "Gán nhầm từ" },
  { value: "UnclearMeaning", label: "Nghĩa chưa rõ" },
  { value: "CutoffContext", label: "Lệch mốc thời gian" },
  { value: "TypoOrFormatError", label: "Lỗi chính tả / Định dạng" },
  { value: "other", label: "Góp ý khác" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ xử lý" },
  { value: "in_review", label: "Đang xem xét" },
  { value: "accepted", label: "Đã xử lý" },
  { value: "rejected", label: "Từ chối" },
];

export function ReportFilterBar({
  filterState,
  onFilterChange,
}: ReportFilterBarProps) {
  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 text-xs sm:text-sm bg-white dark:bg-[#151f28] p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
      {/* Bộ lọc: Đối tượng + Loại lỗi + Trạng thái */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
          <Filter className="w-4 h-4 text-[#5B8267]" />
          <span>Bộ lọc:</span>
        </div>

        {/* 1. Đối tượng (Target) */}
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Đối tượng:</span>
          <div className="relative">
            <select
              value={filterState.targetSurface || "all"}
              onChange={(e) =>
                onFilterChange({
                  targetSurface: e.target.value,
                })
              }
              aria-label="Lọc theo đối tượng"
              className="h-8.5 pl-2.5 pr-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1.5 focus:ring-[#5B8267]/50 appearance-none cursor-pointer shadow-xs transition-colors"
            >
              {TARGET_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* 2. Loại lỗi (Category) */}
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Loại lỗi:</span>
          <div className="relative">
            <select
              value={filterState.category}
              onChange={(e) =>
                onFilterChange({
                  category: e.target.value,
                })
              }
              aria-label="Lọc theo loại lỗi"
              className="h-8.5 pl-2.5 pr-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1.5 focus:ring-[#5B8267]/50 appearance-none cursor-pointer shadow-xs transition-colors"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* 3. Trạng thái */}
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Trạng thái:</span>
          <div className="relative">
            <select
              value={filterState.status}
              onChange={(e) =>
                onFilterChange({
                  status: e.target.value,
                })
              }
              aria-label="Lọc theo trạng thái"
              className="h-8.5 pl-2.5 pr-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1.5 focus:ring-[#5B8267]/50 appearance-none cursor-pointer shadow-xs transition-colors"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Tìm kiếm mã báo cáo hoặc nội dung */}
      <div className="relative min-w-[220px] max-w-xs">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
        <input
          type="text"
          value={filterState.searchQuery}
          onChange={(e) => onFilterChange({ searchQuery: e.target.value })}
          placeholder="Tìm theo mã báo cáo, nội dung..."
          className="w-full h-8.5 pl-8 pr-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1.5 focus:ring-[#5B8267]/50 shadow-xs"
        />
        {filterState.searchQuery && (
          <button
            type="button"
            onClick={() => onFilterChange({ searchQuery: "" })}
            aria-label="Xóa tìm kiếm"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}
