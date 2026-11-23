"use client";

import React from "react";
import { Search, X, ChevronDown, Filter } from "lucide-react";
import { ReportStatus, TargetType } from "@/types/curation";

export interface CuratorFilterState {
  searchQuery: string;
  targetType: "all" | TargetType;
  category: "all" | string;
  status: "all" | ReportStatus;
}

interface ReportFilterBarProps {
  filterState: CuratorFilterState;
  onFilterChange: (newState: Partial<CuratorFilterState>) => void;
}

const TARGET_OPTIONS: { value: "all" | TargetType; label: string }[] = [
  { value: "all", label: "Tất cả mục tiêu" },
  { value: "TranscriptSegment", label: "Câu thoại & Phụ đề Video" },
  { value: "LearningUnit", label: "Từ vựng trong Video" },
  { value: "BankQuestion", label: "Ngân hàng câu hỏi SRS" },
];

const CATEGORY_OPTIONS = [
  { value: "all", label: "Tất cả danh mục" },
  { value: "WrongSpeaker", label: "Gắn sai nhân vật" },
  { value: "Oov", label: "Thiếu từ vựng / Từ mới (OOV)" },
  { value: "AudioVideoSync", label: "Lệch âm thanh & phụ đề" },
  { value: "CutoffContext", label: "Lệch mốc thời gian / cắt cụt" },
  { value: "GrammarOrTranscriptError", label: "Lỗi ngữ pháp / lời thoại gốc" },
  { value: "IncorrectMatching", label: "Gán nhầm từ vựng / highlight" },
  { value: "SubtitleTranslationError", label: "Bản dịch phụ đề sai nghĩa" },
  { value: "WrongAnswerKey", label: "Chấm sai đáp án đúng" },
  { value: "WrongExplanation", label: "Giải thích đáp án sai" },
  { value: "DuplicateOptions", label: "Lựa chọn trắc nghiệm trùng" },
  { value: "TypingEvaluationError", label: "Lỗi chấm bài tự luận gõ" },
  { value: "TypoOrFormatError", label: "Sai chính tả / định dạng" },
];

const STATUS_OPTIONS: { value: "all" | ReportStatus; label: string }[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "Pending", label: "Chờ xử lý" },
  { value: "InReview", label: "Đang thẩm định" },
  { value: "Resolved", label: "Đã khắc phục" },
  { value: "Dismissed", label: "Đã từ chối" },
];

export function ReportFilterBar({
  filterState,
  onFilterChange,
}: ReportFilterBarProps) {
  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 text-xs sm:text-sm bg-white dark:bg-[#151f28] p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
      {/* Bộ lọc: Đối tượng + Loại lỗi + Trạng thái */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
          <Filter className="w-4 h-4 text-[#5B8267]" />
          <span>Bộ lọc:</span>
        </div>

        {/* 1. Đối tượng (TargetType) */}
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Mục tiêu:</span>
          <div className="relative">
            <select
              value={filterState.targetType}
              onChange={(e) =>
                onFilterChange({
                  targetType: e.target.value as "all" | TargetType,
                })
              }
              className="appearance-none pl-2.5 pr-7 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer hover:border-[#5B8267] focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
            >
              {TARGET_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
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
              className="appearance-none pl-2.5 pr-7 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer hover:border-[#5B8267] focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* 3. Trạng thái (Status) */}
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Trạng thái:</span>
          <div className="relative">
            <select
              value={filterState.status}
              onChange={(e) =>
                onFilterChange({
                  status: e.target.value as "all" | ReportStatus,
                })
              }
              className="appearance-none pl-2.5 pr-7 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer hover:border-[#5B8267] focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Tìm kiếm */}
      <div className="relative min-w-[200px] lg:max-w-xs">
        <input
          type="text"
          value={filterState.searchQuery}
          onChange={(e) => onFilterChange({ searchQuery: e.target.value })}
          placeholder="Tìm theo tiêu đề, ID..."
          className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 text-xs focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
        />
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        {filterState.searchQuery && (
          <button
            type="button"
            onClick={() => onFilterChange({ searchQuery: "" })}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}
