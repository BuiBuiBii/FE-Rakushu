"use client";

import React, { useState, useMemo } from "react";
import {
  SrsCoverageStatisticsDto,
  CoverageMatrixCellDto,
} from "@/types/srs-api";
import {
  ChevronDown,
  Filter,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CoverageAccordionViewProps {
  coverageData: SrsCoverageStatisticsDto | null;
  selectedLevel: string;
  selectedType: string;
  onSelectLevelHeader: (level: string) => void;
  onSelectTypeHeader: (type: string) => void;
  onSelectCell: (level: string, type: string) => void;
  onResetFilter?: () => void;
}

const JLPT_ROWS: Array<{
  level: "N5" | "N4" | "N3" | "N2" | "N1";
  title: string;
  sub: string;
  badgeBg: string;
  badgeText: string;
}> = [
  {
    level: "N5",
    title: "JLPT N5 - Căn bản & Nhập môn",
    sub: "Câu chào hỏi, hội thoại cơ bản thường nhật",
    badgeBg: "bg-emerald-500/15 border-emerald-500/30",
    badgeText: "text-emerald-700 dark:text-emerald-300",
  },
  {
    level: "N4",
    title: "JLPT N4 - Sơ cấp nâng cao",
    sub: "Giao tiếp sinh hoạt, chỉ đường, mua sắm",
    badgeBg: "bg-sky-500/15 border-sky-500/30",
    badgeText: "text-sky-700 dark:text-sky-300",
  },
  {
    level: "N3",
    title: "JLPT N3 - Trung cấp thực tế",
    sub: "Đọc hiểu tin tức ngắn, hội thoại công việc thường ngày",
    badgeBg: "bg-amber-500/15 border-amber-500/30",
    badgeText: "text-amber-700 dark:text-amber-300",
  },
  {
    level: "N2",
    title: "JLPT N2 - Trung cao cấp thương mại",
    sub: "Báo chí, phỏng vấn, thương mại và giao dịch kinh doanh",
    badgeBg: "bg-purple-500/15 border-purple-500/30",
    badgeText: "text-purple-700 dark:text-purple-300",
  },
  {
    level: "N1",
    title: "JLPT N1 - Cao cấp chuyên sâu",
    sub: "Văn bản nghị luận xã hội, thuật ngữ chuyên ngành phức tạp",
    badgeBg: "bg-rose-500/15 border-rose-500/30",
    badgeText: "text-rose-700 dark:text-rose-300",
  },
];

const KNOWLEDGE_TYPES: Array<{
  key: "Word" | "Collocation" | "Grammar" | "Terminology" | "ProperNoun";
  label: string;
  romaji: string;
}> = [
  { key: "Word", label: "Từ vựng", romaji: "Word" },
  { key: "Grammar", label: "Ngữ pháp", romaji: "Grammar" },
  { key: "Collocation", label: "Cụm từ cố định", romaji: "Collocation" },
  { key: "Terminology", label: "Thuật ngữ chuyên sâu", romaji: "Terminology" },
  { key: "ProperNoun", label: "Danh từ riêng", romaji: "ProperNoun" },
];

export function CoverageAccordionView({
  coverageData,
  selectedLevel,
  selectedType,
  onSelectLevelHeader,
  onSelectTypeHeader,
  onSelectCell,
  onResetFilter,
}: CoverageAccordionViewProps) {
  // Mặc định mở rộng N5 và bất kỳ cấp độ nào đang được chọn
  const [expandedLevels, setExpandedLevels] = useState<Record<string, boolean>>({
    N5: true,
    N4: true,
  });

  const toggleExpand = (level: string) => {
    setExpandedLevels((prev) => ({
      ...prev,
      [level]: !prev[level],
    }));
  };

  const levelStatsMap = useMemo(() => {
    const map = new Map<string, { totalSaved: number; masteredCount: number; masteryRate: number }>();
    for (const item of JLPT_ROWS) {
      const fromApi = coverageData?.byLevel?.find((l) => l.level === item.level);
      if (fromApi) {
        map.set(item.level, fromApi);
      } else {
        const cells = coverageData?.matrix?.filter((c) => c.jlptLevel === item.level) || [];
        const totalSaved = cells.reduce((sum, c) => sum + c.totalSaved, 0);
        const masteredCount = cells.reduce((sum, c) => sum + c.masteredCount, 0);
        const masteryRate = totalSaved > 0 ? Math.round((masteredCount / totalSaved) * 100) : 0;
        map.set(item.level, { totalSaved, masteredCount, masteryRate });
      }
    }
    return map;
  }, [coverageData]);

  const cellMap = useMemo(() => {
    const map = new Map<string, CoverageMatrixCellDto>();
    if (coverageData?.matrix) {
      for (const cell of coverageData.matrix) {
        map.set(`${cell.jlptLevel}_${cell.knowledgeType}`, cell);
      }
    }
    return map;
  }, [coverageData]);

  const hasFilter = selectedLevel !== "ALL" || selectedType !== "ALL";

  return (
    <div className="space-y-3.5">
      {/* Thanh lọc */}
      {hasFilter && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 text-xs">
          <div className="flex items-center gap-2 text-[#2D3436] dark:text-slate-200">
            <Filter className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>
              Đang lọc danh sách: Cấp độ{" "}
              <strong className="text-[#5B8267] dark:text-emerald-400">
                {selectedLevel === "ALL" ? "Tất cả" : selectedLevel}
              </strong>
              {selectedType !== "ALL" && (
                <>
                  {" "}
                  • Phân loại:{" "}
                  <strong className="text-[#5B8267] dark:text-emerald-400">{selectedType}</strong>
                </>
              )}
            </span>
          </div>
          {onResetFilter && (
            <button
              type="button"
              onClick={onResetFilter}
              className="text-[11px] font-bold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}

      {/* Danh sách 5 Accordion Rows */}
      <div className="space-y-3">
        {JLPT_ROWS.map((row) => {
          const stats = levelStatsMap.get(row.level) || {
            totalSaved: 0,
            masteredCount: 0,
            masteryRate: 0,
          };
          const isExpanded = Boolean(expandedLevels[row.level]);
          const isSelected = selectedLevel === row.level;

          return (
            <div
              key={row.level}
              className={cn(
                "rounded-2xl bg-white dark:bg-[#111923] border transition-all duration-200 overflow-hidden shadow-xs",
                isSelected
                  ? "border-[#5B8267] dark:border-emerald-500 ring-2 ring-[#5B8267]/20"
                  : "border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              )}
            >
              {/* Accordion Row Header */}
              <div
                onClick={() => toggleExpand(row.level)}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none bg-slate-50/40 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={cn(
                      "px-3 py-1 rounded-xl text-xs font-black tracking-wider border shrink-0",
                      row.badgeBg,
                      row.badgeText
                    )}
                  >
                    {row.level}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {row.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {row.sub}
                    </p>
                  </div>
                </div>

                {/* Các chỉ số & Progress bên phải */}
                <div className="flex items-center gap-3 sm:gap-4 shrink-0 justify-between sm:justify-end">
                  {/* Progress bar thu nhỏ */}
                  <div className="flex items-center gap-2">
                    <div className="w-24 sm:w-32 h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#5B8267] dark:bg-emerald-500 rounded-full"
                        style={{ width: `${Math.min(100, stats.masteryRate)}%` }}
                      />
                    </div>
                    <span className="text-xs font-black text-slate-800 dark:text-slate-200 tabular-nums min-w-[36px]">
                      {stats.masteryRate}%
                    </span>
                  </div>

                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums font-semibold">
                    {stats.masteredCount}/{stats.totalSaved} từ
                  </span>

                  {/* Nút lọc nhanh */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLevelHeader(row.level);
                    }}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                      isSelected
                        ? "bg-[#5B8267] text-white"
                        : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                    )}
                  >
                    {isSelected ? "Đang lọc" : "Lọc"}
                  </button>

                  {/* Chevron xoay */}
                  <div
                    className={cn(
                      "w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 transition-transform duration-200",
                      isExpanded ? "rotate-180 text-slate-900 dark:text-white" : ""
                    )}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Accordion Row Body (Bung mở chi tiết 5 loại kiến thức) */}
              {isExpanded && (
                <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 bg-white dark:bg-[#111923] animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {KNOWLEDGE_TYPES.map((kt) => {
                      const cell = cellMap.get(`${row.level}_${kt.key}`) || {
                        totalSaved: 0,
                        masteredCount: 0,
                        masteryPercentage: 0,
                      };
                      const isCellActive =
                        selectedLevel === row.level && selectedType === kt.key;

                      return (
                        <div
                          key={kt.key}
                          onClick={() => onSelectCell(row.level, kt.key)}
                          className={cn(
                            "rounded-xl p-3 border cursor-pointer transition-all duration-150 flex flex-col justify-between",
                            isCellActive
                              ? "bg-[#5B8267]/15 border-[#5B8267] dark:border-emerald-500 shadow-xs"
                              : "bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                          )}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {kt.label}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">
                                {kt.romaji}
                              </span>
                            </div>

                            <div className="flex items-baseline justify-between mt-2">
                              <span className="text-lg font-black text-slate-800 dark:text-slate-100 tabular-nums">
                                {cell.masteredCount}/{cell.totalSaved}
                              </span>
                              <span className="text-xs font-bold text-[#5B8267] dark:text-emerald-400 tabular-nums">
                                {cell.masteryPercentage}%
                              </span>
                            </div>

                            <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-700 mt-1.5 overflow-hidden">
                              <div
                                className="h-full bg-[#5B8267] dark:bg-emerald-500 rounded-full"
                                style={{ width: `${Math.min(100, cell.masteryPercentage)}%` }}
                              />
                            </div>
                          </div>

                          <div className="mt-3 pt-2 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500 dark:text-slate-400">
                              {cell.totalSaved > 0 ? "Bấm để lọc từ" : "Chưa có từ"}
                            </span>
                            <ArrowRight className="w-3 h-3 text-[#5B8267]" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
