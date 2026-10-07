"use client";

import React, { useState } from "react";
import { JLPTLevel } from "@/types/profile";
import { Target, CheckCircle2, TrendingUp, Sparkles, ChevronRight } from "lucide-react";

interface LevelMilestone {
  level: JLPTLevel;
  label: string;
  subLabel: string;
  heightPercent: number; // For the ascending bar chart step (e.g., 28% -> 100%)
  kanjiCount: number;
  vocabCount: number;
  requiredHours: number;
  status: "completed" | "current" | "target" | "upcoming";
  completionPercent: number;
}

interface TargetLevelBarChartProps {
  currentTargetLevel?: JLPTLevel;
  onSelectTargetLevel?: (level: JLPTLevel) => void;
}

const DEFAULT_MILESTONES: LevelMilestone[] = [
  {
    level: "N5",
    label: "Sơ cấp 1",
    subLabel: "Nhập môn Hiragana/Katakana & giao tiếp cơ bản",
    heightPercent: 28,
    kanjiCount: 103,
    vocabCount: 800,
    requiredHours: 150,
    status: "completed",
    completionPercent: 100,
  },
  {
    level: "N4",
    label: "Sơ cấp 2",
    subLabel: "Hội thoại hàng ngày & cấu trúc ngữ pháp thông dụng",
    heightPercent: 46,
    kanjiCount: 284,
    vocabCount: 1500,
    requiredHours: 300,
    status: "completed",
    completionPercent: 100,
  },
  {
    level: "N3",
    label: "Trung cấp 1",
    subLabel: "Hiểu tin tức, video ngắn & đàm thoại tự nhiên",
    heightPercent: 64,
    kanjiCount: 650,
    vocabCount: 3750,
    requiredHours: 450,
    status: "current",
    completionPercent: 82,
  },
  {
    level: "N2",
    label: "Trung cấp 2",
    subLabel: "Xem anime, thời sự không phụ đề & làm việc tại Nhật",
    heightPercent: 82,
    kanjiCount: 1000,
    vocabCount: 6000,
    requiredHours: 600,
    status: "target",
    completionPercent: 54,
  },
  {
    level: "N1",
    label: "Cao cấp",
    subLabel: "Thông thạo toàn diện như người bản xứ & đọc báo chuyên ngành",
    heightPercent: 100,
    kanjiCount: 2000,
    vocabCount: 10000,
    requiredHours: 900,
    status: "upcoming",
    completionPercent: 15,
  },
];

export const TargetLevelBarChart: React.FC<TargetLevelBarChartProps> = ({
  currentTargetLevel = "N2",
  onSelectTargetLevel,
}) => {
  const [activeHoverLevel, setActiveHoverLevel] = useState<JLPTLevel | null>(currentTargetLevel);

  // Mark status dynamically based on currentTargetLevel
  const milestones = DEFAULT_MILESTONES.map((item) => {
    let status: LevelMilestone["status"] = "upcoming";
    const levelOrder: JLPTLevel[] = ["N5", "N4", "N3", "N2", "N1"];
    const targetIdx = levelOrder.indexOf(currentTargetLevel);
    const itemIdx = levelOrder.indexOf(item.level);

    if (item.level === currentTargetLevel) {
      status = "target";
    } else if (itemIdx < targetIdx) {
      status = itemIdx <= 1 ? "completed" : "current";
    } else {
      status = "upcoming";
    }

    return {
      ...item,
      status,
    };
  });

  const selectedData =
    milestones.find((m) => m.level === (activeHoverLevel || currentTargetLevel)) ||
    milestones.find((m) => m.level === currentTargetLevel)!;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-sm transition-all hover:shadow-md">
      {/* 1. Header Section of Bar Chart */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-[#E8A33D] flex items-center justify-center font-bold shadow-sm">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h3 className="text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase">
              Target Level (N5 → N1)
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E8A33D]/15 text-[#E8A33D] border border-[#E8A33D]/30">
              <Target className="w-3 h-3" /> Mục tiêu: {currentTargetLevel}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 pl-10.5">
            Mục tiêu trình độ năng lực tiếng Nhật JLPT theo lộ trình bậc thang
          </p>
        </div>

        {/* Quick Legend / Guide */}
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-400 self-start sm:self-auto">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#5B8267]" />
            <span>Đã đạt</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="w-3.5 h-3 rounded border border-[#E8A33D]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(45deg, #E8A33D, #E8A33D 2px, transparent 2px, transparent 6px)",
              }}
            />
            <span className="text-[#E8A33D] font-bold">Mục tiêu ({currentTargetLevel})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800" />
            <span>Mục tiêu sau</span>
          </div>
        </div>
      </div>

      {/* 2. Main Bar Chart Area (Ascending Bars N5 -> N1) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        {/* The 5 Ascending Bars Layout matching Sketch */}
        <div className="lg:col-span-8 flex flex-col justify-end pt-8 pb-2">
          {/* Chart Canvas Area */}
          <div className="relative h-64 md:h-72 w-full flex items-end justify-between gap-3 md:gap-5 px-3 md:px-6 border-b-2 border-slate-300 dark:border-slate-700">
            {/* Background Grid Lines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20 dark:opacity-10 px-2 pb-2">
              <div className="border-b border-dashed border-slate-400 w-full flex justify-end text-[10px] text-slate-400 font-mono pr-1">
                100% (N1)
              </div>
              <div className="border-b border-dashed border-slate-400 w-full flex justify-end text-[10px] text-slate-400 font-mono pr-1">
                75% (N2)
              </div>
              <div className="border-b border-dashed border-slate-400 w-full flex justify-end text-[10px] text-slate-400 font-mono pr-1">
                50% (N3)
              </div>
              <div className="border-b border-dashed border-slate-400 w-full flex justify-end text-[10px] text-slate-400 font-mono pr-1">
                25% (N4)
              </div>
            </div>

            {/* Bars: N5 -> N4 -> N3 -> N2 -> N1 */}
            {milestones.map((m) => {
              const isTarget = m.level === currentTargetLevel;
              const isHovered = activeHoverLevel === m.level;
              const isCompleted = m.status === "completed";
              const isCurrent = m.status === "current";

              return (
                <div
                  key={m.level}
                  className="flex-1 flex flex-col items-center h-full justify-end relative group cursor-pointer"
                  onMouseEnter={() => setActiveHoverLevel(m.level)}
                  onClick={() => onSelectTargetLevel?.(m.level)}
                >
                  {/* Floating Target Badge above Bar (Matching sketch "+x" / pointer flag) */}
                  {isTarget && (
                    <div className="absolute -top-7 md:-top-8 flex flex-col items-center animate-bounce duration-1000 z-20">
                      <div className="bg-[#E8A33D] text-slate-950 font-black text-[10px] md:text-xs px-2.5 py-0.5 rounded-full shadow-md whitespace-nowrap flex items-center gap-1 border border-amber-200">
                        <Target className="w-3 h-3" />
                        <span>Mục tiêu</span>
                      </div>
                      <div className="w-2 h-2 bg-[#E8A33D] rotate-45 -mt-1" />
                    </div>
                  )}

                  {/* Top Progress Percentage Tag */}
                  <div
                    className={`text-[10px] md:text-xs font-bold mb-1.5 transition-all ${
                      isTarget
                        ? "text-[#E8A33D] font-black scale-110"
                        : isCompleted
                        ? "text-[#5B8267]"
                        : "text-slate-400"
                    }`}
                  >
                    {m.completionPercent}%
                  </div>

                  {/* The Physical Bar */}
                  <div
                    style={{ height: `${m.heightPercent}%` }}
                    className={`w-full max-w-[56px] rounded-t-xl transition-all duration-300 relative overflow-hidden flex flex-col justify-end ${
                      isHovered ? "ring-4 ring-amber-400/30 scale-102 -translate-y-1" : ""
                    } ${
                      isTarget
                        ? "border-2 border-[#E8A33D] shadow-lg shadow-amber-500/20"
                        : isCompleted
                        ? "bg-[#5B8267] border border-[#4d7057] shadow-sm"
                        : isCurrent
                        ? "bg-slate-200 dark:bg-slate-700 border border-slate-300 dark:border-slate-600"
                        : "border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/60 dark:bg-slate-800/40"
                    }`}
                  >
                    {/* If this is the Target Bar: Bold Hatched / Diagonal Stripe pattern matching the sketch layout */}
                    {isTarget && (
                      <div
                        className="absolute inset-0 w-full h-full"
                        style={{
                          backgroundColor: "rgba(232, 163, 61, 0.18)",
                          backgroundImage:
                            "repeating-linear-gradient(45deg, #E8A33D, #E8A33D 4px, transparent 4px, transparent 12px)",
                        }}
                      />
                    )}

                    {/* Progress fill inside current learning bar if not target */}
                    {isCurrent && (
                      <div
                        className="w-full bg-[#5B8267]/70 rounded-t-lg transition-all"
                        style={{ height: `${m.completionPercent}%` }}
                      />
                    )}

                    {/* Subtle completed checkmark icon on completed bars */}
                    {isCompleted && (
                      <div className="absolute top-2 inset-x-0 flex justify-center opacity-80">
                        <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                  </div>

                  {/* Level Label below Axis */}
                  <div className="mt-3 flex flex-col items-center">
                    <span
                      className={`text-xs md:text-sm font-black tracking-wide transition-colors ${
                        isTarget
                          ? "text-[#E8A33D] underline underline-offset-4 decoration-2"
                          : isHovered
                          ? "text-slate-900 dark:text-white"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {m.level}
                    </span>
                    <span className="text-[9px] text-slate-400 hidden sm:block">
                      {m.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Detail Milestone Card (Right side of bar chart) */}
        <div className="lg:col-span-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-black text-sm">
                {selectedData.level}
              </span>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                  {selectedData.label}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedData.level === currentTargetLevel ? "Mục tiêu trọng tâm" : "Cấp độ lộ trình"}
                </p>
              </div>
            </div>

            {selectedData.level === currentTargetLevel && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-[#E8A33D] dark:bg-amber-950/70">
                Đang nhắm tới
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed italic">
            &ldquo;{selectedData.subLabel}&rdquo;
          </p>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="bg-white dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-400 block font-medium">Hán tự (Kanji)</span>
              <span className="text-sm font-black text-slate-800 dark:text-white">
                ~{selectedData.kanjiCount.toLocaleString()} chữ
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-400 block font-medium">Từ vựng (Vocabulary)</span>
              <span className="text-sm font-black text-slate-800 dark:text-white">
                ~{selectedData.vocabCount.toLocaleString()} từ
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-400 block font-medium">Thời gian khuyến nghị</span>
              <span className="text-sm font-black text-slate-800 dark:text-white">
                ~{selectedData.requiredHours} giờ
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-400 block font-medium">Tiến độ hiện tại</span>
              <span className="text-sm font-black text-[#E8A33D]">
                {selectedData.completionPercent}%
              </span>
            </div>
          </div>

          {/* Action indicator */}
          {selectedData.level !== currentTargetLevel && (
            <button
              type="button"
              onClick={() => onSelectTargetLevel?.(selectedData.level)}
              className="w-full mt-2 py-2 px-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/30 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-[#E8A33D] transition-all flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
              <span>Đặt {selectedData.level} làm mục tiêu</span>
              <ChevronRight className="w-3 h-3 ml-auto opacity-60" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
