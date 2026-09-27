"use client";

import React, { useState } from "react";
import {
  Search,
  X,
  AlertTriangle,
  ArrowUpDown,
  LayoutGrid,
  Table2,
  ChevronDown,
  Layers,
} from "lucide-react";
import {
  ReportFilterState,
  SubtitleReportCategory,
  SubtitleReportPriority,
  SubtitleReportStatus,
} from "@/types/curator";
import { cn } from "@/lib/utils";
import { ReportCategoryModal } from "./report-category-modal";

interface ReportFilterBarProps {
  filterState: ReportFilterState;
  onFilterChange: (newState: Partial<ReportFilterState>) => void;
  statusCounts: {
    all: number;
    pending: number;
    accepted: number;
    rejected: number;
  };
  categoryCounts: Record<string, number>;
  viewMode: "card" | "table";
  onViewModeChange: (mode: "card" | "table") => void;
  totalResults: number;
}

const PRIORITY_OPTIONS: { value: "all" | SubtitleReportPriority; label: string }[] = [
  { value: "all", label: "Mọi mức độ ưu tiên" },
  { value: "urgent", label: "Khẩn cấp (Urgent)" },
  { value: "high", label: "Ưu tiên cao (High)" },
  { value: "medium", label: "Trung bình (Medium)" },
  { value: "low", label: "Thấp (Low)" },
];

const CATEGORY_NAMES: Record<SubtitleReportCategory, string> = {
  mistranslation: "Dịch sai nghĩa / Sắc thái",
  timing_mismatch: "Lệch thời gian / Audio sync",
  wrong_spelling: "Sai chính tả / Kanji",
  grammar_error: "Lỗi ngữ pháp / Kính ngữ",
  inappropriate_context: "Không hợp ngữ cảnh / Thô tục",
  other: "Góp ý khác",
};

export function ReportFilterBar({
  filterState,
  onFilterChange,
  statusCounts,
  categoryCounts,
  viewMode,
  onViewModeChange,
  totalResults,
}: ReportFilterBarProps) {
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  const statusTabs: { id: "all" | SubtitleReportStatus; label: string; count: number }[] = [
    { id: "all", label: "Tất cả", count: statusCounts.all },
    { id: "pending", label: "Chờ xử lý", count: statusCounts.pending },
    { id: "accepted", label: "Đã sửa phụ đề", count: statusCounts.accepted },
    { id: "rejected", label: "Từ chối / Giữ nguyên", count: statusCounts.rejected },
  ];

  return (
    <div className="flex flex-col gap-3.5 bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4 transition-colors">
      {/* Top row: Search input + Priority dropdown + Sort dropdown + View switcher */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search Bar */}
        <div className="relative flex-1 min-w-[260px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={filterState.searchQuery}
            onChange={(e) => onFilterChange({ searchQuery: e.target.value })}
            placeholder="Tra cứu từ vựng (草生える), tên video, lý do báo cáo hoặc tên học viên..."
            className="w-full h-11 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] transition-all"
          />
          {filterState.searchQuery && (
            <button
              onClick={() => onFilterChange({ searchQuery: "" })}
              aria-label="Xóa tìm kiếm"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dropdowns & View Switcher */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Priority Filter */}
          <div className="relative flex items-center">
            <AlertTriangle className="absolute left-3 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select
              value={filterState.priority}
              onChange={(e) =>
                onFilterChange({
                  priority: e.target.value as "all" | SubtitleReportPriority,
                })
              }
              aria-label="Lọc theo mức độ ưu tiên"
              className="h-11 pl-8 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] appearance-none cursor-pointer transition-colors"
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className="absolute right-3 pointer-events-none text-slate-400 text-[10px]">
              ▼
            </div>
          </div>

          {/* Sort Dropdown */}
          <div className="relative flex items-center">
            <ArrowUpDown className="absolute left-3 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select
              value={filterState.sortBy}
              onChange={(e) =>
                onFilterChange({
                  sortBy: e.target.value as ReportFilterState["sortBy"],
                })
              }
              aria-label="Sắp xếp danh sách báo cáo"
              className="h-11 pl-8 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] appearance-none cursor-pointer transition-colors"
            >
              <option value="upvotes_desc">Đồng tình (+1) nhiều nhất</option>
              <option value="date_desc">Mới gửi gần nhất</option>
              <option value="priority_desc">Mức độ ưu tiên cao nhất</option>
              <option value="date_asc">Cũ nhất trước</option>
            </select>
            <div className="absolute right-3 pointer-events-none text-slate-400 text-[10px]">
              ▼
            </div>
          </div>

          {/* View Mode Toggle: Thẻ ⊞ vs Bảng ☰ */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
            <button
              onClick={() => onViewModeChange("card")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 min-h-[34px]",
                viewMode === "card"
                  ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#a3c4ad] shadow-sm font-bold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              )}
              title="Chế độ Thẻ (Trực quan & Hiện đại)"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dạng Thẻ</span>
            </button>

            <button
              onClick={() => onViewModeChange("table")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 min-h-[34px]",
                viewMode === "table"
                  ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#a3c4ad] shadow-sm font-bold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              )}
              title="Chế độ Bảng (Danh sách chi tiết)"
            >
              <Table2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dạng Bảng</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom row: Status Filter Tabs + Category Table Button + Results count */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
        {/* Left: Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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

        {/* Right: Category Table Modal Trigger + Active filter badge + Total count */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Button to open Category Table Modal */}
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 hover:bg-[#5B8267]/10 hover:border-[#5B8267]/40 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all duration-150 min-h-[36px] group shadow-sm"
          >
            <Table2 className="w-3.5 h-3.5 text-[#5B8267] group-hover:scale-110 transition-transform" />
            <span>Bảng danh mục lỗi</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5B8267] transition-colors" />
          </button>

          {/* Active Category Tag Filter Indicator */}
          {filterState.category !== "all" && (
            <div className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 text-xs text-[#5B8267] dark:text-[#a3c4ad] font-semibold animate-in fade-in">
              <span className="text-slate-500 dark:text-slate-400">Lỗi:</span>
              <span className="px-2 py-0.5 rounded-lg bg-[#5B8267] text-white font-bold text-[11px] shadow-sm">
                {CATEGORY_NAMES[filterState.category] || filterState.category} (
                {categoryCounts[filterState.category] || 0})
              </span>
              <button
                type="button"
                onClick={() => onFilterChange({ category: "all" })}
                title="Bỏ lọc loại lỗi (Hiển thị tất cả)"
                className="p-1 rounded-lg hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#a3c4ad] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Result Count */}
          <div className="text-xs text-slate-500 dark:text-slate-400 ml-1">
            Kết quả: <strong className="text-[#5B8267] dark:text-[#a3c4ad] font-bold">{totalResults}</strong> báo cáo
          </div>
        </div>
      </div>

      {/* Category Taxonomy Table Modal */}
      <ReportCategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        selectedCategory={filterState.category}
        categoryCounts={categoryCounts}
        onSelectCategory={(category) => onFilterChange({ category })}
        totalReports={statusCounts.all}
      />
    </div>
  );
}
