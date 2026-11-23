"use client";

import React from "react";
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  HelpCircle,
  Layers,
  Mic,
  RotateCcw,
  Search,
  Video,
  X,
  XCircle,
} from "lucide-react";
import { ReportStatus, TargetType } from "@/types/curation";
import { CuratorFilterState } from "@/components/curator/report-filter-bar";

export interface CuratorStatusCounts {
  all: number;
  Pending: number;
  InReview: number;
  Resolved: number;
  Dismissed: number;
}

const TARGET_OPTIONS: {
  id: "all" | TargetType;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: "all", label: "Tất cả mục tiêu", icon: Layers },
  { id: "BankQuestion", label: "Ngân hàng câu hỏi", icon: HelpCircle },
  { id: "TranscriptSegment", label: "Câu thoại & Phụ đề", icon: Video },
  { id: "LearningUnit", label: "Từ vựng trong video", icon: Video },
  { id: "ShadowingAttempt", label: "Luyện Shadowing", icon: Mic },
];

const CATEGORY_OPTIONS = [
  { value: "all", label: "Tất cả danh mục lỗi" },
  { value: "ShadowingReevaluation", label: "Yêu cầu đánh giá lại Shadowing" },
  { value: "WrongSpeaker", label: "Gắn sai nhân vật" },
  { value: "Oov", label: "Thiếu từ vựng / Từ mới (OOV)" },
  { value: "AudioVideoSync", label: "Lệch âm thanh & phụ đề" },
  { value: "CutoffContext", label: "Lệch mốc thời gian / cắt cụt" },
  { value: "GrammarOrTranscriptError", label: "Lỗi ngữ pháp / lời thoại gốc" },
  { value: "IncorrectMatching", label: "Gán nhầm từ vựng / highlight" },
  { value: "SubtitleTranslationError", label: "Bản dịch phụ đề sai nghĩa" },
  { value: "WrongAnswerKey", label: "Đáp án sai" },
  { value: "WrongExplanation", label: "Giải thích sai" },
  { value: "DuplicateOptions", label: "Lựa chọn trùng lặp" },
  { value: "TypingEvaluationError", label: "Lỗi chấm bài gõ" },
  { value: "TypoOrFormatError", label: "Sai chính tả / định dạng" },
];

interface CuratorTriageRailProps {
  filterState: CuratorFilterState;
  statusCounts: CuratorStatusCounts | null;
  onFilterChange: (newState: Partial<CuratorFilterState>) => void;
  onResetFilters: () => void;
}

export function CuratorTriageRail({
  filterState,
  statusCounts,
  onFilterChange,
  onResetFilters,
}: CuratorTriageRailProps) {
  const totalAll = statusCounts?.all ?? 0;

  const hasActiveFilter =
    filterState.status !== "all" ||
    filterState.targetType !== "all" ||
    filterState.category !== "all" ||
    filterState.searchQuery.trim().length > 0;

  const statusRows: Array<{
    id: "all" | ReportStatus;
    label: string;
    count: number | null;
    icon: React.ElementType;
    dotClass: string;
    barClass: string;
  }> = [
    {
      id: "all",
      label: "Tất cả vé",
      count: statusCounts?.all ?? null,
      icon: Layers,
      dotClass: "text-[#5B8267] dark:text-[#84b291]",
      barClass: "bg-[#5B8267]",
    },
    {
      id: "Pending",
      label: "Chờ xử lý",
      count: statusCounts?.Pending ?? null,
      icon: Clock,
      dotClass: "text-amber-600 dark:text-amber-400",
      barClass: "bg-amber-500",
    },
    {
      id: "InReview",
      label: "Đang thẩm định",
      count: statusCounts?.InReview ?? null,
      icon: Search,
      dotClass: "text-blue-600 dark:text-blue-400",
      barClass: "bg-blue-500",
    },
    {
      id: "Resolved",
      label: "Đã khắc phục",
      count: statusCounts?.Resolved ?? null,
      icon: CheckCircle2,
      dotClass: "text-emerald-600 dark:text-emerald-400",
      barClass: "bg-[#5B8267]",
    },
    {
      id: "Dismissed",
      label: "Đã từ chối",
      count: statusCounts?.Dismissed ?? null,
      icon: XCircle,
      dotClass: "text-rose-600 dark:text-rose-400",
      barClass: "bg-rose-500",
    },
  ];

  return (
    <aside className="lg:col-span-3 lg:sticky lg:top-4 space-y-4">
      <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-4">
        {/* Tìm kiếm nhanh */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="curator-report-search"
              className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Tìm kiếm nhanh
            </label>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] dark:text-[#84b291] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="curator-report-search"
              type="text"
              value={filterState.searchQuery}
              onChange={(e) => onFilterChange({ searchQuery: e.target.value })}
              placeholder="Mã #REP, tiêu đề, lỗi..."
              className="w-full pl-8 pr-7 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#18232e] text-xs text-[#2D3436] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-2 focus:ring-[#5B8267]/25"
            />
            {filterState.searchQuery && (
              <button
                type="button"
                aria-label="Xóa từ khóa"
                onClick={() => onFilterChange({ searchQuery: "" })}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Phân bổ theo Trạng thái (Workload Stack) */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
            Trạng thái hàng đợi
          </span>
          <div className="space-y-1.5">
            {statusRows.map((row) => {
              const Icon = row.icon;
              const isActive = filterState.status === row.id;
              const pct =
                row.count !== null && totalAll > 0
                  ? Math.round((row.count / totalAll) * 100)
                  : 0;

              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => onFilterChange({ status: row.id })}
                  aria-pressed={isActive}
                  className={`w-full text-left px-3 py-2 rounded-xl border transition-all cursor-pointer space-y-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B8267]/40 ${
                    isActive
                      ? "border-[#5B8267] bg-[#5B8267]/[0.08] dark:bg-[#5B8267]/15"
                      : "border-transparent hover:bg-slate-50 dark:hover:bg-[#18232e]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${row.dotClass}`} />
                      <span
                        className={`truncate ${
                          isActive
                            ? "font-bold text-[#2D3436] dark:text-white"
                            : "font-medium text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {row.label}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-xs font-bold text-[#2D3436] dark:text-slate-100 shrink-0">
                      {row.count !== null ? row.count : "—"}
                    </span>
                  </div>

                  {row.id !== "all" && row.count !== null && totalAll > 0 && (
                    <div className="h-1 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Đối tượng học liệu */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
            Đối tượng mục tiêu
          </span>
          <div className="space-y-1">
            {TARGET_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isActive = filterState.targetType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onFilterChange({ targetType: opt.id })}
                  aria-pressed={isActive}
                  className={`w-full text-left px-3 py-1.5 rounded-xl text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#5B8267] text-white font-bold shadow-2xs"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#18232e] font-medium"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? "text-white" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Phân loại lỗi */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
          <label
            htmlFor="curator-category-select"
            className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
          >
            Phân loại lỗi
          </label>
          <div className="relative">
            <select
              id="curator-category-select"
              value={filterState.category}
              onChange={(e) => onFilterChange({ category: e.target.value })}
              className="w-full appearance-none pl-3 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#18232e] text-xs font-semibold text-[#2D3436] dark:text-slate-200 cursor-pointer hover:border-[#5B8267] focus:outline-none focus:ring-2 focus:ring-[#5B8267]/25"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>
    </aside>
  );
}
