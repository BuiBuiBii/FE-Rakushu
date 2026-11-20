"use client";

import React, { useMemo, useState } from "react";
import {
  SrsCoverageStatisticsDto,
  CoverageMatrixCellDto,
} from "@/types/srs-api";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Filter,
  Sparkles,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CoverageStackedChartProps {
  coverageData: SrsCoverageStatisticsDto | null;
  selectedLevel: string;
  selectedType: string;
  onSelectLevelHeader: (level: string) => void;
  onSelectTypeHeader: (type: string) => void;
  onSelectCell: (level: string, type: string) => void;
  onResetFilter?: () => void;
}

const JLPT_LEVELS: Array<"N5" | "N4" | "N3" | "N2" | "N1"> = ["N5", "N4", "N3", "N2", "N1"];

const KNOWLEDGE_TYPES: Array<{
  key: "Word" | "Collocation" | "Grammar" | "Terminology" | "ProperNoun";
  label: string;
  color: string;
}> = [
  { key: "Word", label: "Từ vựng", color: "bg-emerald-500" },
  { key: "Grammar", label: "Ngữ pháp", color: "bg-sky-500" },
  { key: "Collocation", label: "Cụm từ", color: "bg-indigo-500" },
  { key: "Terminology", label: "Thuật ngữ", color: "bg-amber-500" },
  { key: "ProperNoun", label: "Tên riêng", color: "bg-purple-500" },
];

export function CoverageStackedChart({
  coverageData,
  selectedLevel,
  selectedType,
  onSelectLevelHeader,
  onSelectTypeHeader,
  onSelectCell,
  onResetFilter,
}: CoverageStackedChartProps) {
  const [hoveredLevel, setHoveredLevel] = useState<string | null>(null);

  // Tính toán số liệu từng cấp độ
  const levelData = useMemo(() => {
    return JLPT_LEVELS.map((lvl) => {
      const fromApi = coverageData?.byLevel?.find((l) => l.level === lvl);
      const cells = coverageData?.matrix?.filter((c) => c.jlptLevel === lvl) || [];
      const totalSaved = fromApi?.totalSaved ?? cells.reduce((sum, c) => sum + c.totalSaved, 0);
      const masteredCount = fromApi?.masteredCount ?? cells.reduce((sum, c) => sum + c.masteredCount, 0);
      const unmasteredCount = Math.max(0, totalSaved - masteredCount);
      const masteryRate = totalSaved > 0 ? Math.round((masteredCount / totalSaved) * 100) : 0;

      return {
        level: lvl,
        totalSaved,
        masteredCount,
        unmasteredCount,
        masteryRate,
        cells,
      };
    });
  }, [coverageData]);

  // Tìm giá trị max để scale chiều cao cột
  const maxTotalSaved = useMemo(() => {
    const maxVal = Math.max(...levelData.map((d) => d.totalSaved), 10);
    return Math.ceil(maxVal / 5) * 5; // Làm tròn lên bội số của 5
  }, [levelData]);

  const activeLevelInfo = useMemo(() => {
    const target = hoveredLevel || (selectedLevel !== "ALL" ? selectedLevel : null) || "N5";
    return levelData.find((d) => d.level === target) || levelData[0];
  }, [hoveredLevel, selectedLevel, levelData]);

  const hasFilter = selectedLevel !== "ALL" || selectedType !== "ALL";

  return (
    <div className="space-y-4">
      {/* Thông tin filter */}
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

      {/* Khung Biểu Đồ Cột */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Cột Trái (8 phần): Biểu đồ cột phân tầng */}
        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5B8267]" />
                <span>So sánh độ phủ giữa 5 cấp độ JLPT</span>
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Bấm vào cột để lọc từ vựng cấp độ tương ứng
              </p>
            </div>

            {/* Legend chú thích */}
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-[#5B8267] inline-block" />
                <span className="text-slate-600 dark:text-slate-300 font-medium">Thành thạo</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-[#2E90D9] inline-block" />
                <span className="text-slate-600 dark:text-slate-300 font-medium">Đã lưu</span>
              </div>
            </div>
          </div>

          {/* Vùng vẽ các cột (Visual Bar Container) */}
          <div className="relative pt-8 pb-2 px-2 sm:px-6">
            {/* Lưới ngang (Grid lines) */}
            <div className="absolute inset-x-2 sm:inset-x-6 top-8 bottom-8 flex flex-col justify-between pointer-events-none opacity-40">
              <div className="border-b border-slate-200 dark:border-slate-700 w-full" />
              <div className="border-b border-slate-200 dark:border-slate-700 w-full" />
              <div className="border-b border-slate-200 dark:border-slate-700 w-full" />
              <div className="border-b border-slate-200 dark:border-slate-700 w-full" />
            </div>

            {/* 5 Cột JLPT */}
            <div className="relative h-56 sm:h-64 flex items-end justify-around gap-2 sm:gap-6 z-10">
              {levelData.map((d) => {
                const isSelected = selectedLevel === d.level;
                const isHovered = hoveredLevel === d.level;
                const totalHeightPct = Math.max(8, (d.totalSaved / maxTotalSaved) * 100);
                const masteredPctOfTotal =
                  d.totalSaved > 0 ? (d.masteredCount / d.totalSaved) * 100 : 0;
                const unmasteredPctOfTotal =
                  d.totalSaved > 0 ? (d.unmasteredCount / d.totalSaved) * 100 : 0;

                return (
                  <div
                    key={d.level}
                    className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative"
                    onMouseEnter={() => setHoveredLevel(d.level)}
                    onMouseLeave={() => setHoveredLevel(null)}
                    onClick={() => onSelectLevelHeader(d.level)}
                  >
                    {/* Floating Hover Card trực tiếp trên đỉnh cột */}
                    <div
                      className={cn(
                        "absolute -top-24 sm:-top-28 z-40 pointer-events-none transform -translate-x-1/2 left-1/2 w-44 sm:w-48 p-2.5 rounded-xl bg-slate-900/95 dark:bg-slate-800/95 text-white shadow-xl border border-slate-700/80 backdrop-blur-xs transition-all duration-200",
                        isHovered
                          ? "opacity-100 scale-100 translate-y-0"
                          : "opacity-0 scale-95 translate-y-1 pointer-events-none"
                      )}
                    >
                      <div className="flex items-center justify-between border-b border-slate-700/70 pb-1.5 mb-1.5">
                        <span className="text-xs font-black text-white flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
                          Cấp độ {d.level}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#5B8267] text-white">
                          {d.masteryRate}% thành thạo
                        </span>
                      </div>
                      <div className="space-y-1 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-slate-300">
                            <span className="w-2 h-2 rounded-full bg-[#2E90D9]" />
                            Đã lưu:
                          </span>
                          <span className="font-bold text-white font-mono">{d.totalSaved} mục</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-slate-300">
                            <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
                            Thành thạo:
                          </span>
                          <span className="font-bold text-emerald-400 font-mono">{d.masteredCount} mục</span>
                        </div>
                      </div>
                      {/* Mini progress bar trong tooltip */}
                      <div className="mt-1.5 w-full h-1.5 rounded-full bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-[#5B8267] rounded-full transition-all duration-300"
                          style={{ width: `${d.masteryRate}%` }}
                        />
                      </div>
                      {/* Mũi tên tooltip hướng xuống cột */}
                      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-slate-900/95 dark:bg-slate-800/95 rotate-45 border-r border-b border-slate-700/80" />
                    </div>

                    {/* Badge số lượng mục trên đỉnh cột */}
                    <div
                      className={cn(
                        "text-[11px] font-bold py-0.5 px-2 rounded-md mb-2 transition-all tabular-nums whitespace-nowrap",
                        isSelected
                          ? "bg-[#5B8267] text-white shadow-sm font-extrabold"
                          : isHovered
                          ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                          : "text-slate-500 dark:text-slate-400"
                      )}
                    >
                      {d.totalSaved} mục ({d.masteryRate}%)
                    </div>

                    {/* Thanh Cột Phân Tầng: 2 Lớp Thành thạo (Matcha) và Đã lưu (Xanh Blue) */}
                    <div
                      className={cn(
                        "w-full max-w-[48px] sm:max-w-[56px] rounded-xl overflow-hidden flex flex-col justify-end transition-all duration-300",
                        isSelected
                          ? "ring-4 ring-[#5B8267]/30 shadow-lg scale-105"
                          : isHovered
                          ? "scale-105 shadow-md ring-2 ring-[#2E90D9]/50"
                          : "opacity-95 hover:opacity-100"
                      )}
                      style={{ height: `${totalHeightPct}%` }}
                    >
                      {/* Tầng trên: Đã lưu (phần chưa đạt thành thạo) */}
                      {d.unmasteredCount > 0 && (
                        <div
                          className="w-full bg-[#2E90D9] dark:bg-sky-500 transition-all duration-300 flex items-center justify-center"
                          style={{ height: `${unmasteredPctOfTotal}%` }}
                          title={`Đã lưu: ${d.totalSaved} mục (Chưa đạt thành thạo: ${d.unmasteredCount})`}
                        />
                      )}

                      {/* Tầng dưới: Thành thạo */}
                      {d.masteredCount > 0 && (
                        <div
                          className="w-full bg-[#5B8267] dark:bg-emerald-600 transition-all duration-300 flex items-center justify-center"
                          style={{ height: `${masteredPctOfTotal}%` }}
                          title={`Thành thạo: ${d.masteredCount} mục`}
                        />
                      )}
                    </div>

                    {/* Nhãn Tên Cấp Độ dưới chân cột */}
                    <div className="mt-3 text-center">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-lg text-xs font-black transition-colors",
                          isSelected
                            ? "bg-[#5B8267] text-white"
                            : isHovered
                            ? "bg-[#2E90D9] text-white"
                            : "text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800"
                        )}
                      >
                        {d.level}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Cột Phải (4 phần): Thẻ chi tiết cấp độ đang xem / hover */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center font-black text-sm">
                  {activeLevelInfo.level}
                </span>
                <div>
                  <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>Chi tiết cấp độ {activeLevelInfo.level}</span>
                    {hoveredLevel && hoveredLevel === activeLevelInfo.level && selectedLevel !== activeLevelInfo.level && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[#2E90D9]/15 text-[#2E90D9] dark:text-sky-300">
                        Xem trước
                      </span>
                    )}
                  </h5>
                  <p className="text-[11px] text-slate-400">
                    {activeLevelInfo.masteryRate}% đã thành thạo
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectLevelHeader(activeLevelInfo.level)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors cursor-pointer"
              >
                {selectedLevel === activeLevelInfo.level ? "Đang lọc" : "Lọc cấp này"}
              </button>
            </div>

            {/* Các chỉ số chính */}
            <div className="grid grid-cols-2 gap-2.5 my-3.5">
              <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40">
                <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">Đã lưu</p>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums">
                  {activeLevelInfo.totalSaved}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/20">
                <p className="text-[10px] font-bold text-[#5B8267] dark:text-emerald-400 uppercase">
                  Thành thạo (≥ 21 ngày)
                </p>
                <p className="text-lg font-black text-[#5B8267] dark:text-emerald-400 tabular-nums">
                  {activeLevelInfo.masteredCount}
                </p>
              </div>
            </div>

            {/* Danh sách phân rã 5 loại kiến thức của cấp này */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Phân loại chi tiết {activeLevelInfo.level}:
              </p>
              {KNOWLEDGE_TYPES.map((kt) => {
                const cell = activeLevelInfo.cells.find((c) => c.knowledgeType === kt.key) || {
                  totalSaved: 0,
                  masteredCount: 0,
                  masteryPercentage: 0,
                };
                const isCellActive =
                  selectedLevel === activeLevelInfo.level && selectedType === kt.key;

                return (
                  <button
                    key={kt.key}
                    type="button"
                    onClick={() => onSelectCell(activeLevelInfo.level, kt.key)}
                    className={cn(
                      "w-full flex items-center justify-between p-2 rounded-xl text-xs transition-all cursor-pointer",
                      isCellActive
                        ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 font-bold border border-[#5B8267]/30"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className={cn("w-2 h-2 rounded-full", kt.color)} />
                      <span>{kt.label}</span>
                    </div>
                    <span className="font-semibold tabular-nums">
                      {cell.masteredCount}/{cell.totalSaved}{" "}
                      <span className="text-[10px] text-slate-400">
                        ({cell.masteryPercentage}%)
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
