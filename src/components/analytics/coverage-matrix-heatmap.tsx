"use client";

import React, { useMemo } from "react";
import {
  CoverageMatrixCellDto,
  SrsCoverageStatisticsDto,
} from "@/types/srs-api";
import { CheckCircle2, BookOpen, Layers, Sparkles, Filter } from "lucide-react";

interface CoverageMatrixHeatmapProps {
  coverageData: SrsCoverageStatisticsDto | null;
  selectedLevel: string; // "ALL" | "N5" | "N4" | "N3" | "N2" | "N1"
  selectedType: string;  // "ALL" | "Word" | "Collocation" | "Grammar" | "Terminology" | "ProperNoun"
  onSelectCell: (level: string, type: string) => void;
  onSelectLevelHeader?: (level: string) => void;
  onSelectTypeHeader?: (type: string) => void;
  onResetFilter?: () => void;
}

const JLPT_LEVELS: Array<"N5" | "N4" | "N3" | "N2" | "N1"> = ["N5", "N4", "N3", "N2", "N1"];

const KNOWLEDGE_TYPES: Array<{
  key: "Word" | "Collocation" | "Grammar" | "Terminology" | "ProperNoun";
  label: string;
  romaji: string;
}> = [
  { key: "Word", label: "Từ vựng", romaji: "Word" },
  { key: "Collocation", label: "Cụm từ cố định", romaji: "Collocation" },
  { key: "Grammar", label: "Ngữ pháp", romaji: "Grammar" },
  { key: "Terminology", label: "Thuật ngữ", romaji: "Terminology" },
  { key: "ProperNoun", label: "Danh từ riêng", romaji: "ProperNoun" },
];

export function CoverageMatrixHeatmap({
  coverageData,
  selectedLevel,
  selectedType,
  onSelectCell,
  onSelectLevelHeader,
  onSelectTypeHeader,
  onResetFilter,
}: CoverageMatrixHeatmapProps) {
  // Bản đồ tra cứu nhanh ô ma trận theo [level_type]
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
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
      {/* Header ma trận */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h3 className="text-base font-bold text-[#2D3436] dark:text-slate-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#5B8267] dark:text-emerald-400" />
            <span>Ma trận độ phủ kiến thức 5×5</span>
            {hasFilter && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#5B8267]/15 text-[#476852] dark:text-emerald-400">
                Đang lọc: {selectedLevel !== "ALL" ? selectedLevel : "Mọi cấp"} ·{" "}
                {selectedType !== "ALL" ? selectedType : "Mọi loại"}
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Phân bổ trực quan số lượng từ đã lưu và tỷ lệ thành thạo (Khoảng cách nhớ ≥ 21 ngày)
          </p>
        </div>

        {/* Legend & Filter reset */}
        <div className="flex items-center gap-2 text-xs shrink-0 flex-wrap">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11.5px] mr-2">
            <span className="w-3 h-3 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 inline-block" />
            <span>0%</span>
            <span className="w-3 h-3 rounded bg-[#5B8267]/30 inline-block" />
            <span>50%</span>
            <span className="w-3 h-3 rounded bg-[#5B8267] inline-block" />
            <span>100%</span>
          </div>

          {hasFilter && onResetFilter && (
            <button
              type="button"
              onClick={onResetFilter}
              className="text-[11.5px] font-bold text-[#5B8267] dark:text-emerald-400 hover:underline px-2.5 py-1 rounded-lg bg-[#5B8267]/10 transition-colors"
            >
              Xem tất cả
            </button>
          )}
        </div>
      </div>

      {/* Bảng ma trận 5x5 responsive */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse min-w-[640px]">
          <thead>
            <tr>
              <th className="p-2.5 text-left text-xs font-bold text-slate-400 uppercase tracking-wider w-40">
                Loại kiến thức \ JLPT
              </th>
              {JLPT_LEVELS.map((lvl) => {
                const isColActive = selectedLevel === lvl;
                const colStats = coverageData?.byLevel.find((b) => b.level === lvl);
                return (
                  <th
                    key={lvl}
                    onClick={() => onSelectLevelHeader?.(lvl)}
                    className={`p-2.5 text-center transition-colors cursor-pointer select-none rounded-t-xl ${
                      isColActive
                        ? "bg-[#5B8267]/15 text-[#476852] dark:text-emerald-400"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200"
                    }`}
                    title={`Lọc danh sách theo cấp độ ${lvl}`}
                  >
                    <div className="font-bold text-sm">{lvl}</div>
                    {colStats && (
                      <div className="text-[10px] font-normal text-slate-400 tabular-nums">
                        {colStats.masteredCount}/{colStats.totalSaved} ({colStats.masteryRate}%)
                      </div>
                    )}
                  </th>
                );
              })}
              <th className="p-2.5 text-center text-xs font-bold text-slate-400 uppercase tracking-wider w-24">
                Tổng loại
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {!coverageData ? (
              KNOWLEDGE_TYPES.map((typeObj) => (
                <tr key={`skel-matrix-${typeObj.key}`} className="animate-pulse">
                  <td className="p-2.5">
                    <div className="h-4 w-24 rounded bg-slate-200/80 dark:bg-slate-800" />
                  </td>
                  {JLPT_LEVELS.map((lvl) => (
                    <td key={`skel-cell-${lvl}-${typeObj.key}`} className="p-1.5">
                      <div className="w-full h-14 rounded-xl bg-slate-200/60 dark:bg-slate-800/60" />
                    </td>
                  ))}
                  <td className="p-2 text-center">
                    <div className="h-4 w-10 mx-auto rounded bg-slate-200/80 dark:bg-slate-800" />
                  </td>
                </tr>
              ))
            ) : (
              KNOWLEDGE_TYPES.map((typeObj) => {
              const isRowActive = selectedType === typeObj.key;
              const rowStats = coverageData?.byType.find((t) => t.type === typeObj.key);

              return (
                <tr
                  key={typeObj.key}
                  className={isRowActive ? "bg-[#5B8267]/5 dark:bg-[#5B8267]/10" : ""}
                >
                  {/* Cột tiêu đề loại kiến thức */}
                  <td
                    onClick={() => onSelectTypeHeader?.(typeObj.key)}
                    className={`p-2.5 transition-colors cursor-pointer select-none rounded-l-xl ${
                      isRowActive
                        ? "text-[#476852] dark:text-emerald-400 font-bold"
                        : "text-slate-700 dark:text-slate-200 hover:text-[#5B8267]"
                    }`}
                    title={`Lọc danh sách theo loại ${typeObj.label}`}
                  >
                    <div className="text-xs font-bold">{typeObj.label}</div>
                    <div className="text-[10px] text-slate-400 font-sans">{typeObj.romaji}</div>
                  </td>

                  {/* 5 Ô theo từng JLPT Level */}
                  {JLPT_LEVELS.map((lvl) => {
                    const cell = cellMap.get(`${lvl}_${typeObj.key}`);
                    const total = cell?.totalSaved ?? 0;
                    const mastered = cell?.masteredCount ?? 0;
                    const pct = cell?.masteryPercentage ?? 0;

                    const isCellSelected = selectedLevel === lvl && selectedType === typeObj.key;
                    const isCellHighlighted =
                      (selectedLevel === lvl && selectedType === "ALL") ||
                      (selectedType === typeObj.key && selectedLevel === "ALL") ||
                      isCellSelected;

                    // Tính màu nền ô theo tỷ lệ thành thạo
                    let bgIntensity = "bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800";
                    if (total > 0) {
                      if (pct >= 80) {
                        bgIntensity = "bg-[#5B8267]/25 dark:bg-[#5B8267]/30 border-[#5B8267]/40";
                      } else if (pct >= 50) {
                        bgIntensity = "bg-[#5B8267]/15 dark:bg-[#5B8267]/20 border-[#5B8267]/30";
                      } else if (pct > 0) {
                        bgIntensity = "bg-[#5B8267]/8 dark:bg-[#5B8267]/12 border-[#5B8267]/20";
                      } else {
                        bgIntensity = "bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/50 dark:border-amber-900/30";
                      }
                    }

                    return (
                      <td key={`${lvl}_${typeObj.key}`} className="p-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectCell(lvl, typeObj.key)}
                          className={`w-full p-2 rounded-xl border text-center transition-all cursor-pointer relative group flex flex-col items-center justify-center gap-1 ${bgIntensity} ${
                            isCellSelected
                              ? "ring-2 ring-[#5B8267] shadow-sm scale-102 font-bold"
                              : isCellHighlighted
                              ? "border-[#5B8267]/60"
                              : "hover:scale-102 hover:shadow-2xs"
                          }`}
                          title={`${typeObj.label} (${lvl}): ${mastered}/${total} thành thạo (${pct}%)`}
                        >
                          <div className="flex items-center justify-center gap-1 text-xs tabular-nums text-slate-800 dark:text-slate-100">
                            <span className="font-bold">{mastered}</span>
                            <span className="text-slate-400">/</span>
                            <span className="text-slate-600 dark:text-slate-400">{total}</span>
                          </div>

                          {/* Thanh tiến độ mini */}
                          <div className="w-full bg-slate-200/70 dark:bg-slate-700/70 h-1 rounded-full overflow-hidden">
                            <div
                              className="bg-[#5B8267] h-full rounded-full transition-all duration-300"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>

                          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                            {total > 0 ? `${pct}%` : "—"}
                          </span>
                        </button>
                      </td>
                    );
                  })}

                  {/* Tổng dòng (Total per knowledge type) */}
                  <td className="p-2 text-center text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums rounded-r-xl">
                    {rowStats ? (
                      <div>
                        <span>{rowStats.masteredCount}/{rowStats.totalSaved}</span>
                        <div className="text-[10px] font-normal text-slate-400">
                          {rowStats.masteryRate}%
                        </div>
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            }))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
