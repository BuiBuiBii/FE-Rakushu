"use client";

import React, { useMemo } from "react";
import {
  SrsCoverageStatisticsDto,
  CoverageMatrixCellDto,
} from "@/types/srs-api";
import {
  CheckCircle2,
  BookOpen,
  ArrowRight,
  Filter,
  Sparkles,
  Award,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CoverageLevelCardsProps {
  coverageData: SrsCoverageStatisticsDto | null;
  selectedLevel: string;
  selectedType: string;
  onSelectCell: (level: string, type: string) => void;
  onSelectLevelHeader: (level: string) => void;
  onSelectTypeHeader: (type: string) => void;
  onResetFilter?: () => void;
}

const JLPT_CONFIG: Array<{
  level: "N5" | "N4" | "N3" | "N2" | "N1";
  label: string;
  sub: string;
  badgeBg: string;
  badgeText: string;
}> = [
  {
    level: "N5",
    label: "Nhập môn",
    sub: "Giao tiếp cơ bản hàng ngày",
    badgeBg: "bg-emerald-500/15 border-emerald-500/30",
    badgeText: "text-emerald-700 dark:text-emerald-300",
  },
  {
    level: "N4",
    label: "Sơ cấp",
    sub: "Hội thoại quen thuộc",
    badgeBg: "bg-sky-500/15 border-sky-500/30",
    badgeText: "text-sky-700 dark:text-sky-300",
  },
  {
    level: "N3",
    label: "Trung cấp",
    sub: "Tình huống thực tế đời sống",
    badgeBg: "bg-amber-500/15 border-amber-500/30",
    badgeText: "text-amber-700 dark:text-amber-300",
  },
  {
    level: "N2",
    label: "Trung cao",
    sub: "Tin tức, công sở thương mại",
    badgeBg: "bg-purple-500/15 border-purple-500/30",
    badgeText: "text-purple-700 dark:text-purple-300",
  },
  {
    level: "N1",
    label: "Cao cấp",
    sub: "Văn bản chuyên sâu, hàn lâm",
    badgeBg: "bg-rose-500/15 border-rose-500/30",
    badgeText: "text-rose-700 dark:text-rose-300",
  },
];

const KNOWLEDGE_TYPES: Array<{
  key: "Word" | "Collocation" | "Grammar" | "Terminology" | "ProperNoun";
  label: string;
}> = [
  { key: "Word", label: "Từ vựng" },
  { key: "Grammar", label: "Ngữ pháp" },
  { key: "Collocation", label: "Cụm từ" },
  { key: "Terminology", label: "Thuật ngữ" },
  { key: "ProperNoun", label: "Tên riêng" },
];

export function CoverageLevelCards({
  coverageData,
  selectedLevel,
  selectedType,
  onSelectCell,
  onSelectLevelHeader,
  onSelectTypeHeader,
  onResetFilter,
}: CoverageLevelCardsProps) {
  // Bản đồ ô ma trận theo key `level_type`
  const cellMap = useMemo(() => {
    const map = new Map<string, CoverageMatrixCellDto>();
    if (coverageData?.matrix) {
      for (const cell of coverageData.matrix) {
        map.set(`${cell.jlptLevel}_${cell.knowledgeType}`, cell);
      }
    }
    return map;
  }, [coverageData]);

  // Thống kê tổng hợp từng cấp độ
  const levelStatsMap = useMemo(() => {
    const map = new Map<string, { totalSaved: number; masteredCount: number; masteryRate: number }>();
    for (const item of JLPT_CONFIG) {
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

  const hasFilter = selectedLevel !== "ALL" || selectedType !== "ALL";

  return (
    <div className="space-y-4">
      {/* Thanh trạng thái lọc nếu có */}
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
                  <strong className="text-[#5B8267] dark:text-emerald-400">
                    {KNOWLEDGE_TYPES.find((k) => k.key === selectedType)?.label || selectedType}
                  </strong>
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

      {/* Grid 5 Thẻ Cấp Độ JLPT */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {JLPT_CONFIG.map((cfg) => {
          const stats = levelStatsMap.get(cfg.level) || {
            totalSaved: 0,
            masteredCount: 0,
            masteryRate: 0,
          };
          const isLevelSelected = selectedLevel === cfg.level;

          return (
            <div
              key={cfg.level}
              className={cn(
                "rounded-2xl bg-white dark:bg-[#111923] border p-4 flex flex-col justify-between transition-all duration-200",
                isLevelSelected
                  ? "border-[#5B8267] dark:border-emerald-500 shadow-md ring-2 ring-[#5B8267]/30 dark:ring-emerald-500/20"
                  : "border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs"
              )}
            >
              {/* Header Thẻ: Badge JLPT + Tên cấp độ */}
              <div>
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-xl text-xs font-black tracking-wider border shrink-0",
                        cfg.badgeBg,
                        cfg.badgeText
                      )}
                    >
                      {cfg.level}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {cfg.label}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {cfg.sub}
                      </p>
                    </div>
                  </div>

                  {/* Nút lọc cấp độ */}
                  <button
                    type="button"
                    onClick={() => onSelectLevelHeader(cfg.level)}
                    title={isLevelSelected ? "Hủy chọn cấp độ này" : `Lọc tất cả từ ${cfg.level}`}
                    className={cn(
                      "p-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0",
                      isLevelSelected
                        ? "bg-[#5B8267] text-white"
                        : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                    )}
                  >
                    <Filter className="w-3 h-3" />
                  </button>
                </div>

                {/* Chỉ số hoàn thành lớn */}
                <div className="pt-3 pb-2.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-black text-[#2D3436] dark:text-white tabular-nums">
                      {stats.masteryRate}%
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {stats.masteredCount}/{stats.totalSaved} từ thuộc
                    </span>
                  </div>

                  {/* Thanh tiến độ chính */}
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#5B8267] dark:bg-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, stats.masteryRate)}%` }}
                    />
                  </div>
                </div>

                {/* Phân rã 5 loại kiến thức dạng danh sách mini */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Phân bổ loại kiến thức:
                  </p>
                  {KNOWLEDGE_TYPES.map((kt) => {
                    const cell = cellMap.get(`${cfg.level}_${kt.key}`) || {
                      totalSaved: 0,
                      masteredCount: 0,
                      masteryPercentage: 0,
                    };
                    const isCellActive =
                      selectedLevel === cfg.level && selectedType === kt.key;

                    return (
                      <button
                        key={kt.key}
                        type="button"
                        onClick={() => onSelectCell(cfg.level, kt.key)}
                        className={cn(
                          "w-full flex items-center justify-between px-2 py-1 rounded-lg text-[11px] transition-all cursor-pointer text-left",
                          isCellActive
                            ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 font-bold border border-[#5B8267]/30"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-medium"
                        )}
                        title={`Lọc: ${cfg.level} • ${kt.label} (${cell.masteredCount}/${cell.totalSaved} từ)`}
                      >
                        <span className="truncate">{kt.label}</span>
                        <div className="flex items-center gap-1.5 shrink-0 ml-1">
                          <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                            {cell.totalSaved}
                          </span>
                          {cell.totalSaved > 0 && (
                            <span className="text-[9.5px] text-[#5B8267] dark:text-emerald-400 font-bold">
                              ({cell.masteryPercentage}%)
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nút bấm xem danh sách từ ở đáy thẻ */}
              <button
                type="button"
                onClick={() => onSelectLevelHeader(cfg.level)}
                className={cn(
                  "mt-3.5 w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                  isLevelSelected
                    ? "bg-[#5B8267] text-white hover:bg-[#4a6b54]"
                    : "bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700"
                )}
              >
                <span>{isLevelSelected ? "Đang chọn" : `Xem từ ${cfg.level}`}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
