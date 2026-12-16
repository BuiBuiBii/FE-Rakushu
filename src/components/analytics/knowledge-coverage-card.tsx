"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  KnowledgeUnitType,
  LearnerKnowledgeCoverageDto,
} from "@/types/learner-analytics";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

interface KnowledgeCoverageCardProps {
  coverage: LearnerKnowledgeCoverageDto;
  selectedLevel?: string | "ALL";
  selectedType?: KnowledgeUnitType | "ALL";
  selectedMastery?: "ALL" | "MASTERED" | "LEARNING";
  onSelectLevel?: (level: string | "ALL") => void;
  onSelectType?: (type: KnowledgeUnitType | "ALL") => void;
  onSelectMastery?: (mastery: "ALL" | "MASTERED" | "LEARNING") => void;
}

const levelChartConfig: ChartConfig = {
  savedCount: {
    label: "Đã lưu",
    color: "#2E90D9",
  },
  masteredCount: {
    label: "Thành thạo",
    color: "#5B8267",
  },
};

const KNOWLEDGE_TYPE_META: Record<
  KnowledgeUnitType,
  { label: string; color: string }
> = {
  Word: { label: "Từ vựng", color: "#5B8267" },
  Grammar: { label: "Ngữ pháp", color: "#0284C7" },
  Collocation: { label: "Cụm từ", color: "#6366F1" },
  Terminology: { label: "Thuật ngữ", color: "#F59E0B" },
  ProperNoun: { label: "Tên riêng", color: "#A855F7" },
};

const typeChartConfig: ChartConfig = {
  Word: { label: "Từ vựng", color: "#5B8267" },
  Grammar: { label: "Ngữ pháp", color: "#0284C7" },
  Collocation: { label: "Cụm từ", color: "#6366F1" },
  Terminology: { label: "Thuật ngữ", color: "#F59E0B" },
  ProperNoun: { label: "Tên riêng", color: "#A855F7" },
};

export function KnowledgeCoverageCard({
  coverage,
  selectedLevel = "ALL",
  selectedType = "ALL",
  selectedMastery = "ALL",
  onSelectLevel,
  onSelectType,
  onSelectMastery,
}: KnowledgeCoverageCardProps) {
  const levelOrder = ["N5", "N4", "N3", "N2", "N1"];
  const typeOrder = ["Word", "Grammar", "Collocation", "Terminology", "ProperNoun"];

  const sortedLevels = useMemo(
    () =>
      [...coverage.byProficiencyLevel].sort(
        (a, b) => levelOrder.indexOf(a.levelCode) - levelOrder.indexOf(b.levelCode)
      ),
    [coverage.byProficiencyLevel]
  );

  const isAllLevels = selectedLevel === "ALL";

  const typeDonutData = useMemo(() => {
    // Nếu chưa chọn theo N12345 (isAllLevels) -> Hiện tổng toàn bộ
    // Nếu đã chọn 1 cấp độ cụ thể (N5..N1) và có matrix -> Lọc phân loại của riêng cấp độ đó
    const sourceData =
      !isAllLevels && coverage.matrix && coverage.matrix.length > 0
        ? typeOrder.map((kt) => {
            const cell = coverage.matrix?.find(
              (c) => c.levelCode === selectedLevel && c.knowledgeType === kt
            );
            return {
              knowledgeType: kt as KnowledgeUnitType,
              savedCount: cell?.savedCount ?? 0,
              masteredCount: cell?.masteredCount ?? 0,
            };
          })
        : coverage.byKnowledgeType;

    return [...sourceData]
      .sort(
        (a, b) =>
          typeOrder.indexOf(a.knowledgeType) -
          typeOrder.indexOf(b.knowledgeType)
      )
      .map((item) => {
        const meta = KNOWLEDGE_TYPE_META[item.knowledgeType] ?? {
          label: item.knowledgeType,
          color: "#64748B",
        };
        const masteryRate =
          item.savedCount > 0
            ? Math.round((item.masteredCount / item.savedCount) * 100)
            : 0;
        return {
          ...item,
          name: meta.label,
          fill: meta.color,
          masteryRate,
        };
      });
  }, [coverage.byKnowledgeType, coverage.matrix, isAllLevels, selectedLevel]);

  const totalSavedUnits = useMemo(
    () => typeDonutData.reduce((sum, item) => sum + item.savedCount, 0),
    [typeDonutData]
  );

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col gap-3.5 h-full">
      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
            Độ phủ kiến thức
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tất cả mục đã lưu và thành thạo theo cấp độ và loại kiến thức
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#2E90D9]" />
            Đã lưu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#5B8267]" />
            Thành thạo
          </span>
        </div>
      </div>

      {(coverage.unclassifiedSaved ?? 0) > 0 && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Có {coverage.unclassifiedSaved} mục đã lưu chưa được xếp cấp độ JLPT
          {coverage.unclassifiedMastered ? `, trong đó ${coverage.unclassifiedMastered} mục đã thành thạo` : ""}.
        </p>
      )}

      {/* 1. Grouped Bar Chart: N5 -> N1 */}
      <div className="space-y-1.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Tiến độ theo 5 cấp độ N5 → N1
          </h3>
          <div className="flex items-center gap-1">
            {levelOrder.map((lvl) => {
              const isSelected = selectedLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onSelectLevel?.(isSelected ? "ALL" : lvl)}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                    isSelected
                      ? "bg-[#2E90D9] text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                  title={`Lọc danh sách theo cấp độ ${lvl}`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>

        <ChartContainer
          config={levelChartConfig}
          className="h-[175px] w-full outline-none focus:outline-none [&_*]:outline-none [&_svg]:outline-none select-none"
        >
          <BarChart
            data={sortedLevels}
            margin={{ top: 8, right: 8, left: -18, bottom: 2 }}
            barGap={4}
            className="outline-none focus:outline-none [&_*]:outline-none select-none cursor-pointer"
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-slate-300 dark:stroke-slate-700" />
            <XAxis
              dataKey="levelCode"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fontWeight: 700 }}
              dy={4}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              tick={{ fontSize: 11 }}
            />
            <ChartTooltip
              cursor={{ fill: "rgba(46, 144, 217, 0.08)", radius: 4 }}
              position={{ y: 0 }}
              allowEscapeViewBox={{ x: true, y: true }}
              wrapperStyle={{ pointerEvents: "none", zIndex: 50 }}
              content={
                <ChartTooltipContent
                  className="py-1.5 px-2.5 text-[11px] shadow-md border-slate-200 dark:border-slate-700"
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as
                      | { levelCode?: string; levelName?: string; masteryRate?: number }
                      | undefined;
                    if (!row) return "";
                    return `${row.levelName || row.levelCode} (${row.masteryRate ?? 0}% thành thạo)`;
                  }}
                  valueFormatter={(val) => `${val} mục`}
                />
              }
            />
            <Bar
              dataKey="savedCount"
              name="Đã lưu"
              fill="#2E90D9"
              radius={[5, 5, 0, 0]}
              maxBarSize={22}
              className="cursor-pointer outline-none focus:outline-none"
              onClick={(entry: any) => {
                const code = entry?.levelCode || entry?.payload?.levelCode;
                if (code) {
                  onSelectLevel?.(selectedLevel === code && selectedMastery === "ALL" ? "ALL" : code);
                  onSelectMastery?.("ALL");
                }
              }}
            >
              {sortedLevels.map((entry) => (
                <Cell
                  key={`saved-${entry.levelCode}`}
                  fill="#2E90D9"
                  opacity={selectedLevel === "ALL" || selectedLevel === entry.levelCode ? 1 : 0.35}
                  className="outline-none focus:outline-none transition-opacity duration-200"
                />
              ))}
            </Bar>
            <Bar
              dataKey="masteredCount"
              name="Thành thạo"
              fill="#5B8267"
              radius={[5, 5, 0, 0]}
              maxBarSize={22}
              className="cursor-pointer outline-none focus:outline-none"
              onClick={(entry: any) => {
                const code = entry?.levelCode || entry?.payload?.levelCode;
                if (code) {
                  const reset = selectedLevel === code && selectedMastery === "MASTERED";
                  onSelectLevel?.(reset ? "ALL" : code);
                  onSelectMastery?.(reset ? "ALL" : "MASTERED");
                }
              }}
            >
              {sortedLevels.map((entry) => (
                <Cell
                  key={`mastered-${entry.levelCode}`}
                  fill="#5B8267"
                  opacity={selectedLevel === "ALL" || selectedLevel === entry.levelCode ? 1 : 0.35}
                  className="outline-none focus:outline-none transition-opacity duration-200"
                />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800/90" />

      {/* 2. Donut Chart: 5 Knowledge Types */}
      <div className="space-y-2 shrink-0">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {isAllLevels ? "Phân loại tất cả mục đã lưu" : `Phân loại chi tiết ${selectedLevel}`}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4">
          <div className="sm:col-span-5 relative h-[155px]">
            <ChartContainer
              config={typeChartConfig}
              className="h-full w-full aspect-auto outline-none focus:outline-none [&_*]:outline-none [&_svg]:outline-none select-none"
            >
              <PieChart className="outline-none focus:outline-none [&_*]:outline-none select-none">
                <Pie
                  data={typeDonutData}
                  dataKey="savedCount"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={44}
                  outerRadius={66}
                  paddingAngle={2}
                  strokeWidth={0}
                  className="outline-none focus:outline-none [&_*]:outline-none cursor-pointer"
                  onClick={(entry: any) => {
                    const clickedType =
                      entry?.knowledgeType || entry?.payload?.knowledgeType;
                    if (clickedType) {
                      onSelectType?.(
                        selectedType === clickedType
                          ? "ALL"
                          : (clickedType as KnowledgeUnitType)
                      );
                    }
                  }}
                >
                  {typeDonutData.map((entry) => {
                    const isSelected = selectedType === entry.knowledgeType;
                    return (
                      <Cell
                        key={entry.knowledgeType}
                        fill={entry.fill}
                        className="outline-none focus:outline-none transition-all duration-200 cursor-pointer"
                        opacity={selectedType === "ALL" || isSelected ? 1 : 0.35}
                        stroke={isSelected ? "#2D3436" : "none"}
                        strokeWidth={isSelected ? 3 : 0}
                      />
                    );
                  })}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-extrabold tabular-nums text-[#2D3436] dark:text-white leading-none">
                {totalSavedUnits}
              </span>
              <span className="text-[11px] font-medium text-slate-400 mt-1">
                đơn vị
              </span>
            </div>
          </div>

          {/* Clean Breakdown Legend (prevents pie label collision & supports filtering) */}
          <div className="sm:col-span-7 space-y-1">
            {typeDonutData.map((item) => {
              const share =
                totalSavedUnits > 0
                  ? Math.round((item.savedCount / totalSavedUnits) * 100)
                  : 0;
              const isSelected = selectedType === item.knowledgeType;
              return (
                <button
                  key={item.knowledgeType}
                  type="button"
                  onClick={() =>
                    onSelectType?.(
                      isSelected ? "ALL" : (item.knowledgeType as KnowledgeUnitType)
                    )
                  }
                  className={`w-full flex items-center justify-between gap-2 text-xs px-2 py-0.5 rounded-lg transition-colors text-left ${
                    isSelected
                      ? "bg-slate-100 dark:bg-slate-800 ring-1 ring-slate-300 dark:ring-slate-700 font-bold"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  }`}
                  title={`Lọc danh sách theo ${item.name}`}
                >
                  <div className="flex items-center gap-2 shrink-0 min-w-[76px]">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.fill }}
                    />
                    <span className="font-semibold text-[#2D3436] dark:text-slate-200 truncate">
                      {item.name}
                    </span>
                  </div>

                  {/* Thanh tiến độ mini ở giữa lấp đầy khoảng trống */}
                  <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800/80 overflow-hidden mx-1.5">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        backgroundColor: item.fill,
                        width: `${Math.min(100, Math.max(0, item.masteryRate))}%`,
                      }}
                    />
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                    <span className="font-bold text-[#2D3436] dark:text-slate-100">
                      {item.masteredCount}/{item.savedCount}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
